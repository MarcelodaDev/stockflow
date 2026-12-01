const express = require('express');
const router = express.Router();
const db = require('../db');
const { HttpError } = require('../middleware/errorHandler');

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function parseRange(query) {
    const { from, to } = query;
    if (from && !DATE_RE.test(from)) throw new HttpError(400, 'Formato de fecha inválido en "from" (YYYY-MM-DD)', 'BAD_DATE');
    if (to && !DATE_RE.test(to)) throw new HttpError(400, 'Formato de fecha inválido en "to" (YYYY-MM-DD)', 'BAD_DATE');
    return { from: from || null, to: to || null };
}

function toCsv(rows) {
    if (rows.length === 0) return '';
    const headers = Object.keys(rows[0]);
    const escape = (v) => {
        if (v === null || v === undefined) return '';
        const s = String(v);
        return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    return [headers.join(','), ...rows.map((r) => headers.map((h) => escape(r[h])).join(','))].join('\n');
}

function send(res, rows, format, filename) {
    if (format === 'csv') {
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}.csv"`);
        return res.send('﻿' + toCsv(rows)); // BOM so Excel reads UTF-8 accents
    }
    res.json(rows);
}

router.get('/sales', async (req, res, next) => {
    try {
        const { from, to } = parseRange(req.query);
        const where = [];
        const params = [];
        if (from) { where.push('s.sale_date >= ?'); params.push(from); }
        if (to) { where.push('s.sale_date <= ?'); params.push(`${to} 23:59:59`); }
        const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';

        const [rows] = await db.query(
            `SELECT s.id, s.sale_date, c.name as cliente,
                    s.quantity as unidades,
                    ROUND(s.total_price, 2) as total,
                    ROUND(s.profit, 2) as ganancia
             FROM sales s
             LEFT JOIN clients c ON c.id = s.client_id
             ${clause}
             ORDER BY s.sale_date DESC`,
            params
        );

        send(res, rows, req.query.format, 'reporte-ventas');
    } catch (err) {
        next(err);
    }
});

router.get('/inventory', async (req, res, next) => {
    try {
        const [rows] = await db.query(
            `SELECT id, name as producto, brand as marca, category as categoria, stock,
                    ROUND(purchase_price, 2) as costo_unitario,
                    ROUND(sale_price, 2) as precio_venta,
                    ROUND(stock * purchase_price, 2) as valor_inventario,
                    ROUND(stock * (sale_price - purchase_price - COALESCE(vfi, 0)), 2) as ganancia_esperada
             FROM products
             ORDER BY name`
        );
        send(res, rows, req.query.format, 'reporte-inventario');
    } catch (err) {
        next(err);
    }
});

router.get('/profit', async (req, res, next) => {
    try {
        const { from, to } = parseRange(req.query);
        const groupBy = req.query.groupBy === 'month' ? 'month' : 'day';
        const bucket = groupBy === 'month' ? 'substr(sale_date, 1, 7)' : 'substr(sale_date, 1, 10)';

        const where = [];
        const params = [];
        if (from) { where.push('sale_date >= ?'); params.push(from); }
        if (to) { where.push('sale_date <= ?'); params.push(`${to} 23:59:59`); }
        const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';

        const [rows] = await db.query(
            `SELECT ${bucket} as periodo,
                    COUNT(*) as ventas,
                    ROUND(SUM(total_price), 2) as ingresos,
                    ROUND(SUM(profit), 2) as ganancia
             FROM sales ${clause}
             GROUP BY periodo
             ORDER BY periodo`,
            params
        );
        send(res, rows, req.query.format, 'reporte-ganancias');
    } catch (err) {
        next(err);
    }
});

module.exports = router;
