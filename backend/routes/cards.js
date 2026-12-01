const express = require('express');
const router = express.Router();
const db = require('../db');
const { calculateDates } = require('../lib/cardCycle');

// Get all cards with recommendation status
router.get('/', async (req, res, next) => {
    try {
        const [rows] = await db.query('SELECT * FROM cards');
        const cardsWithAnalysis = rows.map(calculateDates);

        const statusOrder = { 'GREEN': 1, 'YELLOW': 2, 'RED': 3 };
        cardsWithAnalysis.sort((a, b) => {
            if (statusOrder[a.recommendation_status] !== statusOrder[b.recommendation_status]) {
                return statusOrder[a.recommendation_status] - statusOrder[b.recommendation_status];
            }
            return a.days_since_cut - b.days_since_cut;
        });

        res.json(cardsWithAnalysis);
    } catch (err) {
        next(err);
    }
});

// Add a new card
router.post('/', async (req, res, next) => {
    try {
        const { name, bank, last_digits, cut_day, payment_day, payment_type = 'fixed', available_limit = 0 } = req.body;
        const [result] = await db.query(
            `INSERT INTO cards (name, bank, last_digits, cut_day, payment_day, payment_type, available_limit) VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [name, bank, last_digits, cut_day, payment_day, payment_type, available_limit]
        );
        res.status(201).json({ id: result.insertId });
    } catch (err) {
        next(err);
    }
});

// Delete a card
router.delete('/:id', async (req, res, next) => {
    const cardId = req.params.id;
    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();
        await conn.query('DELETE FROM expenses WHERE card_id = ?', [cardId]);
        await conn.query('DELETE FROM cards WHERE id = ?', [cardId]);
        await conn.commit();
        res.json({ message: 'Deleted' });
    } catch (err) {
        await conn.rollback();
        next(err);
    } finally {
        conn.release();
    }
});

// Edit a card
router.put('/:id', async (req, res, next) => {
    try {
        const { name, bank, last_digits, cut_day, payment_day, payment_type = 'fixed', available_limit = 0 } = req.body;
        const cardId = req.params.id;
        await db.query(
            `UPDATE cards SET name = ?, bank = ?, last_digits = ?, cut_day = ?, payment_day = ?, payment_type = ?, available_limit = ? WHERE id = ?`,
            [name, bank, last_digits, cut_day, payment_day, payment_type, available_limit, cardId]
        );
        res.json({ message: 'Card updated' });
    } catch (err) {
        next(err);
    }
});

// Pay card in full
router.post('/:id/pay', async (req, res, next) => {
    const cardId = req.params.id;
    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();
        const [rows] = await conn.query('SELECT SUM(amount) as total_debt FROM expenses WHERE card_id = ? AND is_paid = 0', [cardId]);
        const debt = rows[0].total_debt || 0;
        
        await conn.query('UPDATE expenses SET is_paid = 1 WHERE card_id = ? AND is_paid = 0', [cardId]);
        await conn.query('UPDATE cards SET available_limit = available_limit + ? WHERE id = ?', [debt, cardId]);
        
        await conn.commit();
        res.json({ message: 'Card paid successfully', restored_amount: debt });
    } catch (err) {
        await conn.rollback();
        next(err);
    } finally {
        conn.release();
    }
});

module.exports = router;
