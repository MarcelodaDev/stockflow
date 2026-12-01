const express = require('express');
const router = express.Router();
const db = require('../db');
const { calculateDates, debtForCurrentCycle } = require('../lib/cardCycle');

const RANGES = { '7d': 7, '30d': 30, '90d': 90, all: null };

function rangeStart(range) {
    const days = RANGES[range];
    if (!days) return null;
    const d = new Date();
    d.setDate(d.getDate() - days);
    return d.toISOString().split('T')[0];
}

// Daily buckets are too noisy past a month, monthly too coarse below it.
function bucketExpr(range) {
    return range === '90d' || range === 'all'
        ? "substr(sale_date, 1, 7)"
        : "substr(sale_date, 1, 10)";
}

router.get('/stats', async (req, res, next) => {
    try {
        const range = RANGES[req.query.range] !== undefined ? req.query.range : '30d';
        const from = rangeStart(range);
        const bucket = bucketExpr(range);

        const dateFilter = from ? 'WHERE sale_date >= ?' : '';
        const dateParams = from ? [from] : [];

        const [totals] = await db.query(
            `SELECT COUNT(*) as sales_count,
                    COALESCE(SUM(total_price), 0) as revenue,
                    COALESCE(SUM(profit), 0) as profit
             FROM sales ${dateFilter}`,
            dateParams
        );

        const [timeline] = await db.query(
            `SELECT ${bucket} as bucket,
                    COUNT(*) as sales,
                    ROUND(SUM(total_price), 2) as revenue,
                    ROUND(SUM(profit), 2) as profit
             FROM sales ${dateFilter}
             GROUP BY bucket
             ORDER BY bucket`,
            dateParams
        );

        const itemsFilter = from ? 'WHERE s.sale_date >= ?' : '';

        const [topProducts] = await db.query(
            `SELECT p.name, p.brand,
                    SUM(si.quantity) as units,
                    ROUND(SUM(si.quantity * si.unit_price), 2) as revenue
             FROM sale_items si
             JOIN sales s ON s.id = si.sale_id
             JOIN products p ON p.id = si.product_id
             ${itemsFilter}
             GROUP BY si.product_id
             ORDER BY units DESC
             LIMIT 8`,
            dateParams
        );

        const [byCategory] = await db.query(
            `SELECT COALESCE(p.category, 'Sin categoría') as category,
                    SUM(si.quantity) as units,
                    ROUND(SUM(si.quantity * si.unit_price), 2) as revenue
             FROM sale_items si
             JOIN sales s ON s.id = si.sale_id
             JOIN products p ON p.id = si.product_id
             ${itemsFilter}
             GROUP BY category
             ORDER BY revenue DESC`,
            dateParams
        );

        const [inventory] = await db.query(
            `SELECT COALESCE(SUM(stock), 0) as total_units,
                    COALESCE(SUM(stock * purchase_price), 0) as cost_value,
                    COALESCE(SUM(stock * (sale_price - purchase_price - COALESCE(vfi, 0))), 0) as expected_profit,
                    COUNT(*) as product_count,
                    SUM(CASE WHEN stock <= 5 THEN 1 ELSE 0 END) as low_stock_count
             FROM products`
        );

        const [lowStock] = await db.query(
            `SELECT id, name, brand, stock FROM products WHERE stock <= 5 ORDER BY stock ASC LIMIT 10`
        );

        const [rawCards] = await db.query('SELECT * FROM cards');
        const [expenses] = await db.query('SELECT card_id, amount, is_paid, estimated_payment_date FROM expenses');

        const cards = rawCards
            .map(calculateDates)
            .map((card) => ({ ...card, debt_amount: debtForCurrentCycle(card, expenses) }))
            .sort((a, b) => new Date(a.next_payment_date) - new Date(b.next_payment_date));

        res.json({
            range,
            totals: {
                sales_count: totals[0].sales_count,
                revenue: Number(totals[0].revenue.toFixed(2)),
                profit: Number(totals[0].profit.toFixed(2)),
                inventory_units: inventory[0].total_units,
                inventory_cost_value: Number(inventory[0].cost_value.toFixed(2)),
                expected_profit: Number(inventory[0].expected_profit.toFixed(2)),
                product_count: inventory[0].product_count,
                low_stock_count: inventory[0].low_stock_count,
                total_debt: Number(cards.reduce((sum, c) => sum + c.debt_amount, 0).toFixed(2)),
            },
            timeline,
            topProducts,
            byCategory,
            lowStock,
            cards,
            bestCard: cards.length ? [...cards].sort((a, b) => b.financing_days - a.financing_days)[0] : null,
        });
    } catch (err) {
        next(err);
    }
});

module.exports = router;
