const express = require('express');
const router = express.Router();
const db = require('../db');
const config = require('../config');
const { sendWhatsAppMessage, isReady } = require('../whatsappClient');

// A single malformed row used to 500 the whole list endpoint.
function safeParse(json) {
    if (!json) return null;
    try {
        return JSON.parse(json);
    } catch {
        return null;
    }
}

// Batches every sale's items into one query instead of one query per sale.
async function attachItemsToSales(sales) {
    if (sales.length === 0) return sales;

    const placeholders = sales.map(() => '?').join(',');
    const [items] = await db.query(
        `SELECT si.*, p.name as product_name FROM sale_items si
         JOIN products p ON si.product_id = p.id
         WHERE si.sale_id IN (${placeholders})`,
        sales.map((s) => s.id)
    );

    const bySale = new Map();
    for (const item of items) {
        if (!bySale.has(item.sale_id)) bySale.set(item.sale_id, []);
        bySale.get(item.sale_id).push(item);
    }

    for (const sale of sales) {
        sale.items = bySale.get(sale.id) || [];
    }
    return sales;
}

const parseRow = (row) => ({ ...row, shipping_details: safeParse(row.shipping_details) });

// Get all sales (paginated, searchable)
router.get('/', async (req, res, next) => {
    try {
        const page = Math.max(1, Number(req.params.page ?? req.query.page) || 1);
        const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 50));
        const offset = (page - 1) * limit;

        const where = [];
        const params = [];
        if (req.query.q) {
            where.push('(clients.name LIKE ? OR sales.description LIKE ?)');
            params.push(`%${req.query.q}%`, `%${req.query.q}%`);
        }
        if (req.query.from) {
            where.push('sales.sale_date >= ?');
            params.push(req.query.from);
        }
        if (req.query.to) {
            where.push('sales.sale_date <= ?');
            params.push(`${req.query.to} 23:59:59`);
        }
        const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';

        const [countRows] = await db.query(
            `SELECT COUNT(*) as total FROM sales LEFT JOIN clients ON sales.client_id = clients.id ${clause}`,
            params
        );

        const [rows] = await db.query(
            `SELECT sales.*, clients.name as client_name
             FROM sales
             LEFT JOIN clients ON sales.client_id = clients.id
             ${clause}
             ORDER BY sales.sale_date DESC
             LIMIT ? OFFSET ?`,
            [...params, limit, offset]
        );

        const data = await attachItemsToSales(rows.map(parseRow));
        res.json({ data, page, limit, total: countRows[0].total });
    } catch (err) {
        next(err);
    }
});

// Get sales for a specific client
router.get('/client/:clientId', async (req, res, next) => {
    try {
        const [rows] = await db.query(
            `SELECT sales.*, clients.name as client_name
             FROM sales
             LEFT JOIN clients ON sales.client_id = clients.id
             WHERE sales.client_id = ?
             ORDER BY sales.sale_date DESC`,
            [req.params.clientId]
        );
        res.json(await attachItemsToSales(rows.map(parseRow)));
    } catch (err) {
        next(err);
    }
});

// Register a new sale (multi-product)
router.post('/', async (req, res) => {
    const { client_id, description, shipping_details, items } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: 'Debe incluir al menos un producto en la venta.' });
    }

    for (const item of items) {
        if (!item.product_id || !item.quantity || item.quantity <= 0) {
            return res.status(400).json({ error: 'Cada producto debe tener product_id y cantidad válida.' });
        }
    }

    const conn = await db.getConnection();

    try {
        await conn.beginTransaction();

        const productIds = items.map(i => i.product_id);
        const placeholders = productIds.map(() => '?').join(',');
        const [products] = await conn.query(`SELECT * FROM products WHERE id IN (${placeholders})`, productIds);
        
        const productMap = {};
        products.forEach(p => { productMap[p.id] = p; });

        for (const item of items) {
            const product = productMap[item.product_id];
            if (!product) {
                await conn.rollback();
                conn.release();
                return res.status(404).json({ error: `Producto ID ${item.product_id} no encontrado.` });
            }
            if (product.stock < item.quantity) {
                await conn.rollback();
                conn.release();
                return res.status(400).json({ error: `Stock insuficiente para "${product.name}". Disponible: ${product.stock}` });
            }
        }

        let totalPrice = 0;
        let totalProfit = 0;
        const enrichedItems = items.map(item => {
            const p = productMap[item.product_id];
            const unit_price = p.sale_price;
            const unit_profit = p.sale_price - p.purchase_price - (p.vfi || 0);
            totalPrice += unit_price * item.quantity;
            totalProfit += unit_profit * item.quantity;
            return { ...item, unit_price, unit_profit, product: p };
        });

        const saleDate = new Date().toISOString().split('T')[0];

        const [saleResult] = await conn.query(
            `INSERT INTO sales (product_id, client_id, quantity, description, sale_date, total_price, profit, shipping_details)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                enrichedItems[0].product_id,
                client_id || null,
                enrichedItems.reduce((s, i) => s + i.quantity, 0),
                description || null,
                saleDate,
                totalPrice,
                totalProfit,
                shipping_details ? JSON.stringify(shipping_details) : null
            ]
        );

        const saleId = saleResult.insertId;

        for (const item of enrichedItems) {
            await conn.query(
                `INSERT INTO sale_items (sale_id, product_id, quantity, unit_price, unit_profit)
                 VALUES (?, ?, ?, ?, ?)`,
                [saleId, item.product_id, item.quantity, item.unit_price, item.unit_profit]
            );

            await conn.query(
                `UPDATE products SET stock = stock - ? WHERE id = ?`,
                [item.quantity, item.product_id]
            );
        }

        await conn.commit();
        res.json({ message: 'Venta registrada correctamente.', totalPrice, profit: totalProfit });

        // --- WHATSAPP NOTIFICATION ---
        if (isReady() && config.ADMIN_PHONE) {
            let mensaje = `✅ *NUEVA VENTA REGISTRADA*\n`;
            enrichedItems.forEach(i => {
                mensaje += `• ${i.quantity}x ${i.product.name} — $${(i.unit_price * i.quantity).toFixed(2)}\n`;
            });
            mensaje += `*Total:* $${totalPrice.toFixed(2)}\n`;
            if (description) mensaje += `*Desc:* ${description}\n`;
            const clientLabel = client_id ? ` (ID Cliente: ${client_id})` : ' Público General';
            mensaje += `*Cliente:*${clientLabel}\n\n`;

            if (shipping_details) {
                mensaje += `📦 *DETALLES DE ${shipping_details.type.toUpperCase()}*\n`;
                if (shipping_details.type === 'Entrega') {
                    mensaje += `*Dirección:* ${shipping_details.address || 'No especificada'}\n`;
                    if (shipping_details.phone) mensaje += `*Celular:* ${shipping_details.phone}\n`;
                } else if (shipping_details.type === 'Envío') {
                    mensaje += `*Servicio:* ${shipping_details.courier}\n`;
                    mensaje += `*A nombre de:* ${shipping_details.name} (CI: ${shipping_details.dni})\n`;
                    if (shipping_details.phone) mensaje += `*Celular:* ${shipping_details.phone}\n`;
                    mensaje += `*Ciudad:* ${shipping_details.city}\n`;
                    mensaje += `*Dirección/Agencia:* ${shipping_details.address}\n`;
                }
            } else {
                mensaje += `🏪 *Entrega:* En Persona\n`;
            }

            sendWhatsAppMessage(config.ADMIN_PHONE, mensaje);
        }
    } catch (err) {
        await conn.rollback();
        res.status(500).json({ error: 'Error al registrar la venta.' });
    } finally {
        conn.release();
    }
});

// Update a sale (multi-product)
router.put('/:id', async (req, res) => {
    const saleId = req.params.id;
    const { client_id, description, shipping_details, items } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: 'Debe incluir al menos un producto en la venta.' });
    }

    const conn = await db.getConnection();

    try {
        await conn.beginTransaction();

        const [oldItems] = await conn.query('SELECT * FROM sale_items WHERE sale_id = ?', [saleId]);

        const newProductIds = items.map(i => i.product_id);
        const placeholders = newProductIds.map(() => '?').join(',');
        const [products] = await conn.query(`SELECT * FROM products WHERE id IN (${placeholders})`, newProductIds);

        const productMap = {};
        products.forEach(p => { productMap[p.id] = p; });

        const stockRestoreMap = {};
        oldItems.forEach(oi => {
            stockRestoreMap[oi.product_id] = (stockRestoreMap[oi.product_id] || 0) + oi.quantity;
        });

        for (const item of items) {
            const product = productMap[item.product_id];
            if (!product) {
                await conn.rollback();
                conn.release();
                return res.status(404).json({ error: `Producto ID ${item.product_id} no encontrado.` });
            }
            const willBeRestored = stockRestoreMap[item.product_id] || 0;
            const availableAfterRestore = product.stock + willBeRestored;
            if (availableAfterRestore < item.quantity) {
                await conn.rollback();
                conn.release();
                return res.status(400).json({ error: `Stock insuficiente para "${product.name}". Máximo: ${availableAfterRestore}` });
            }
        }

        let totalPrice = 0;
        let totalProfit = 0;
        const enrichedItems = items.map(item => {
            const p = productMap[item.product_id];
            const unit_price = p.sale_price;
            const unit_profit = p.sale_price - p.purchase_price - (p.vfi || 0);
            totalPrice += unit_price * item.quantity;
            totalProfit += unit_profit * item.quantity;
            return { ...item, unit_price, unit_profit };
        });

        // Restore old stock
        for (const oi of oldItems) {
            await conn.query(`UPDATE products SET stock = stock + ? WHERE id = ?`, [oi.quantity, oi.product_id]);
        }

        // Delete old sale_items
        await conn.query('DELETE FROM sale_items WHERE sale_id = ?', [saleId]);

        for (const item of enrichedItems) {
            await conn.query(
                `INSERT INTO sale_items (sale_id, product_id, quantity, unit_price, unit_profit)
                 VALUES (?, ?, ?, ?, ?)`,
                [saleId, item.product_id, item.quantity, item.unit_price, item.unit_profit]
            );

            await conn.query(
                `UPDATE products SET stock = stock - ? WHERE id = ?`,
                [item.quantity, item.product_id]
            );
        }

        await conn.query(
            `UPDATE sales SET client_id = ?, quantity = ?, description = ?, total_price = ?, profit = ?, shipping_details = ? WHERE id = ?`,
            [
                client_id || null,
                enrichedItems.reduce((s, i) => s + i.quantity, 0),
                description || null,
                totalPrice,
                totalProfit,
                shipping_details ? JSON.stringify(shipping_details) : null,
                saleId
            ]
        );

        await conn.commit();
        res.json({ message: 'Venta actualizada correctamente.', totalPrice, profit: totalProfit });

    } catch (err) {
        await conn.rollback();
        res.status(500).json({ error: 'Error al actualizar la venta.' });
    } finally {
        conn.release();
    }
});

// Delete a sale
router.delete('/:id', async (req, res) => {
    const saleId = req.params.id;
    const conn = await db.getConnection();

    try {
        await conn.beginTransaction();

        const [items] = await conn.query('SELECT * FROM sale_items WHERE sale_id = ?', [saleId]);

        if (items.length === 0) {
            // Legacy sale check
            const [sales] = await conn.query('SELECT * FROM sales WHERE id = ?', [saleId]);
            if (sales.length === 0) {
                await conn.rollback();
                conn.release();
                return res.status(404).json({ error: 'Venta no encontrada.' });
            }
            const sale = sales[0];
            if (sale.product_id && sale.quantity) {
                await conn.query(`UPDATE products SET stock = stock + ? WHERE id = ?`, [sale.quantity, sale.product_id]);
            }
        } else {
            for (const item of items) {
                await conn.query(`UPDATE products SET stock = stock + ? WHERE id = ?`, [item.quantity, item.product_id]);
            }
        }

        await conn.query('DELETE FROM sale_items WHERE sale_id = ?', [saleId]);
        await conn.query('DELETE FROM sales WHERE id = ?', [saleId]);

        await conn.commit();
        res.json({ message: 'Venta eliminada correctamente.' });

    } catch (err) {
        await conn.rollback();
        res.status(500).json({ error: 'Error al eliminar la venta.' });
    } finally {
        conn.release();
    }
});

module.exports = router;
