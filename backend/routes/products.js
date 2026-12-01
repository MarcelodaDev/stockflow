const express = require('express');
const router = express.Router();
const db = require('../db');
const { ROLES, requireRole } = require('../middleware/rbac');

// These three spend credit-card limit and write to `expenses`, so they are admin-only
// even though the rest of /api/products is open to vendedor.
const adminOnly = requireRole(ROLES.ADMIN);

// Get all products
router.get('/', async (req, res, next) => {
    try {
        const [rows] = await db.query('SELECT * FROM products ORDER BY name ASC');
        res.json(rows);
    } catch (err) {
        next(err);
    }
});

// Add a new product
router.post('/', async (req, res, next) => {
    try {
        const { name, brand, category, purchase_price, sale_price, stock = 0, vfi = 0 } = req.body;
        const [result] = await db.query(
            `INSERT INTO products (name, brand, category, purchase_price, sale_price, stock, vfi) VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [name, brand, category, purchase_price, sale_price, stock, vfi]
        );
        res.status(201).json({ id: result.insertId });
    } catch (err) {
        next(err);
    }
});

// Edit a product
router.put('/:id', async (req, res, next) => {
    try {
        const { name, brand, category, purchase_price, sale_price, vfi = 0 } = req.body;
        const productId = req.params.id;
        await db.query(
            `UPDATE products SET name = ?, brand = ?, category = ?, purchase_price = ?, sale_price = ?, vfi = ? WHERE id = ?`,
            [name, brand, category, purchase_price, sale_price, vfi, productId]
        );
        res.json({ message: 'Product updated' });
    } catch (err) {
        next(err);
    }
});

// Delete a product
router.delete('/:id', async (req, res, next) => {
    try {
        const productId = req.params.id;
        await db.query('DELETE FROM products WHERE id = ?', [productId]);
        res.json({ message: 'Product deleted' });
    } catch (err) {
        next(err);
    }
});

// Restock a product using a credit card or cash
router.post('/:id/buy', adminOnly, async (req, res, next) => {
    const productId = req.params.id;
    const { card_id, quantity, estimated_payment_date } = req.body;

    if (!card_id || !quantity || quantity <= 0) {
        return res.status(400).json({ error: 'card_id and positive quantity are required' });
    }

    const isCash = card_id === 'cash';
    const conn = await db.getConnection();

    try {
        await conn.beginTransaction();

        const [products] = await conn.query('SELECT * FROM products WHERE id = ?', [productId]);
        if (products.length === 0) {
            await conn.rollback();
            conn.release();
            return res.status(404).json({ error: 'Product not found' });
        }
        
        const product = products[0];
        const totalCost = product.purchase_price * quantity;
        const description = `Compra de inventario: ${quantity}x ${product.name}`;
        const purchaseDate = new Date().toISOString().split('T')[0]; // Format YYYY-MM-DD

        // 1. Add expense
        const finalCardId = isCash ? null : card_id;
        const isPaid = isCash ? 1 : 0;
        await conn.query(
            `INSERT INTO expenses (card_id, amount, description, purchase_date, is_paid, product_id, quantity, estimated_payment_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [finalCardId, totalCost, description, purchaseDate, isPaid, productId, quantity, isCash ? null : estimated_payment_date]
        );

        // 2. Reduce card available limit (if not cash)
        if (!isCash) {
            await conn.query(
                `UPDATE cards SET available_limit = available_limit - ? WHERE id = ?`,
                [totalCost, card_id]
            );
        }

        // 3. Update product stock
        await conn.query(
            `UPDATE products SET stock = stock + ? WHERE id = ?`,
            [quantity, productId]
        );

        await conn.commit();
        res.json({ message: 'Restock successful', totalCost });
    } catch (err) {
        await conn.rollback();
        res.status(500).json({ error: 'Failed to restock product' });
    } finally {
        conn.release();
    }
});

// Get stock history for a product
router.get('/:id/stock-history', async (req, res, next) => {
    try {
        const productId = req.params.id;
        const [rows] = await db.query(`
            SELECT e.id, e.amount, e.purchase_date, e.quantity, e.card_id, c.name as card_name, c.bank as card_bank 
            FROM expenses e
            LEFT JOIN cards c ON e.card_id = c.id
            WHERE e.product_id = ?
            ORDER BY e.purchase_date DESC
        `, [productId]);
        res.json(rows);
    } catch (err) {
        next(err);
    }
});

// Delete a stock history entry (expense)
router.delete('/stock-history/:expense_id', adminOnly, async (req, res, next) => {
    const expenseId = req.params.expense_id;
    const conn = await db.getConnection();

    try {
        await conn.beginTransaction();

        const [expenses] = await conn.query('SELECT * FROM expenses WHERE id = ? AND product_id IS NOT NULL', [expenseId]);
        if (expenses.length === 0) {
            await conn.rollback();
            conn.release();
            return res.status(404).json({ error: 'Stock entry not found' });
        }
        const expense = expenses[0];

        // Restore card limit if it was bought with a card
        if (expense.card_id) {
            await conn.query(`UPDATE cards SET available_limit = available_limit + ? WHERE id = ?`, [expense.amount, expense.card_id]);
        }

        // Restore product stock
        await conn.query(`UPDATE products SET stock = stock - ? WHERE id = ?`, [expense.quantity, expense.product_id]);

        // Delete expense
        await conn.query(`DELETE FROM expenses WHERE id = ?`, [expenseId]);

        await conn.commit();
        res.json({ message: 'Stock entry deleted successfully' });
    } catch (err) {
        await conn.rollback();
        res.status(500).json({ error: 'Failed to delete stock entry' });
    } finally {
        conn.release();
    }
});

// Edit a stock history entry quantity
router.put('/stock-history/:expense_id', adminOnly, async (req, res, next) => {
    const expenseId = req.params.expense_id;
    const { new_quantity } = req.body;

    if (new_quantity == null || new_quantity < 0) {
        return res.status(400).json({ error: 'Valid positive new_quantity is required' });
    }

    const conn = await db.getConnection();

    try {
        await conn.beginTransaction();

        const [expenses] = await conn.query('SELECT e.*, p.purchase_price FROM expenses e JOIN products p ON e.product_id = p.id WHERE e.id = ?', [expenseId]);
        if (expenses.length === 0) {
            await conn.rollback();
            conn.release();
            return res.status(404).json({ error: 'Stock entry not found' });
        }
        const expense = expenses[0];

        const qtyDiff = new_quantity - expense.quantity;
        const amountDiff = qtyDiff * expense.purchase_price;
        const newAmount = expense.amount + amountDiff;
        const newDescription = `Compra de inventario: ${new_quantity}x (Editado)`;

        // Update card limit (subtract amountDiff) if it was bought with a card
        if (expense.card_id) {
            await conn.query(`UPDATE cards SET available_limit = available_limit - ? WHERE id = ?`, [amountDiff, expense.card_id]);
        }

        // Update product stock (add qtyDiff)
        await conn.query(`UPDATE products SET stock = stock + ? WHERE id = ?`, [qtyDiff, expense.product_id]);

        // Update expense 
        await conn.query(`UPDATE expenses SET quantity = ?, amount = ?, description = ? WHERE id = ?`, [new_quantity, newAmount, newDescription, expenseId]);

        await conn.commit();
        res.json({ message: 'Stock entry updated successfully' });
    } catch (err) {
        await conn.rollback();
        res.status(500).json({ error: 'Failed to update stock entry' });
    } finally {
        conn.release();
    }
});

module.exports = router;
