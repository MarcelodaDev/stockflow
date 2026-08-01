const express = require('express');
const router = express.Router();
const db = require('../db');

// Get all expenses
router.get('/', async (req, res) => {
    try {
        const { card_id } = req.query;
        let query = `
            SELECT expenses.*, cards.name as card_name, cards.cut_day, cards.payment_day 
            FROM expenses 
            JOIN cards ON expenses.card_id = cards.id 
            ORDER BY expenses.purchase_date DESC
        `;
        let params = [];

        if (card_id) {
            query = `
                SELECT expenses.*, cards.name as card_name, cards.cut_day, cards.payment_day 
                FROM expenses 
                JOIN cards ON expenses.card_id = cards.id 
                WHERE expenses.card_id = ? 
                ORDER BY expenses.purchase_date DESC
            `;
            params.push(card_id);
        }

        const [rows] = await db.query(query, params);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Add a new expense
router.post('/', async (req, res) => {
    try {
        const { card_id, amount, description, purchase_date, estimated_payment_date } = req.body;
        const [result] = await db.query(
            `INSERT INTO expenses (card_id, amount, description, purchase_date, estimated_payment_date, is_paid) VALUES (?, ?, ?, ?, ?, 0)`,
            [card_id, amount, description, purchase_date, estimated_payment_date]
        );
        res.status(201).json({ id: result.insertId });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Edit an expense
router.put('/:id', async (req, res) => {
    try {
        const expenseId = req.params.id;
        const { card_id, amount, description, purchase_date, estimated_payment_date } = req.body;
        await db.query(
            `UPDATE expenses SET card_id = ?, amount = ?, description = ?, purchase_date = ?, estimated_payment_date = ? WHERE id = ?`,
            [card_id, amount, description, purchase_date, estimated_payment_date, expenseId]
        );
        res.json({ message: 'Expense updated' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Delete an expense
router.delete('/:id', async (req, res) => {
    const expenseId = req.params.id;
    const conn = await db.getConnection();
    
    try {
        await conn.beginTransaction();
        
        const [expenses] = await conn.query('SELECT * FROM expenses WHERE id = ?', [expenseId]);
        if (expenses.length === 0) {
            await conn.rollback();
            conn.release();
            return res.status(404).json({ error: 'Expense not found' });
        }
        const expense = expenses[0];

        // Restore card limit (MySQL handles decimal numbers fine without precision issues)
        await conn.query(
            `UPDATE cards SET available_limit = available_limit + ? WHERE id = ?`,
            [expense.amount, expense.card_id]
        );

        // Restore product stock if it was a restock
        if (expense.product_id) {
            await conn.query(
                `UPDATE products SET stock = stock - ? WHERE id = ?`,
                [expense.quantity, expense.product_id]
            );
        }

        // Delete the expense
        await conn.query('DELETE FROM expenses WHERE id = ?', [expenseId]);
        
        await conn.commit();
        res.json({ message: 'Expense deleted successfully' });
    } catch (err) {
        await conn.rollback();
        res.status(500).json({ error: 'Failed to delete expense' });
    } finally {
        conn.release();
    }
});

// Mark expense as paid
router.put('/:id/pay', async (req, res) => {
    try {
        const expenseId = req.params.id;
        const { is_paid } = req.body;
        await db.query(
            `UPDATE expenses SET is_paid = ? WHERE id = ?`,
            [is_paid ? 1 : 0, expenseId]
        );
        res.json({ message: 'Status updated' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
