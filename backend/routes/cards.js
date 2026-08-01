const express = require('express');
const router = express.Router();
const db = require('../db');

const calculateDates = (card) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth();
    const currentDate = today.getDate();

    let lastCutDate;
    if (currentDate >= card.cut_day) {
        lastCutDate = new Date(currentYear, currentMonth, card.cut_day);
    } else {
        lastCutDate = new Date(currentYear, currentMonth - 1, card.cut_day);
    }

    const getPaymentDateForCut = (cutDate) => {
        if (card.payment_type === 'days_after') {
            const payDate = new Date(cutDate);
            payDate.setDate(payDate.getDate() + card.payment_day);
            return payDate;
        } else {
            let py = cutDate.getFullYear();
            let pm = cutDate.getMonth();
            if (card.payment_day < card.cut_day) {
                pm += 1;
            }
            return new Date(py, pm, card.payment_day);
        }
    };

    let nextPaymentDate = getPaymentDateForCut(lastCutDate);
    if (today > nextPaymentDate) {
        let nextCutDateTemp = new Date(currentYear, currentMonth, card.cut_day);
        if (currentDate >= card.cut_day) {
            nextCutDateTemp = new Date(currentYear, currentMonth + 1, card.cut_day);
        }
        nextPaymentDate = getPaymentDateForCut(nextCutDateTemp);
    }

    const diffTime = Math.abs(today - lastCutDate);
    const daysSinceCut = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    let nextCutDate = new Date(currentYear, currentMonth, card.cut_day);
    if (currentDate >= card.cut_day) {
        nextCutDate = new Date(currentYear, currentMonth + 1, card.cut_day);
    }
    const daysUntilNextCut = Math.ceil((nextCutDate - today) / (1000 * 60 * 60 * 24));

    const paymentIfBoughtToday = getPaymentDateForCut(nextCutDate);
    const financingDays = Math.ceil((paymentIfBoughtToday - today) / (1000 * 60 * 60 * 24));

    const formatStr = (d) => {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    };

    return {
        ...card,
        last_cut_date: formatStr(lastCutDate),
        next_payment_date: formatStr(nextPaymentDate),
        payment_if_bought_today: formatStr(paymentIfBoughtToday),
        financing_days: financingDays,
        days_since_cut: daysSinceCut,
        days_until_next_cut: daysUntilNextCut,
        recommendation_status: daysSinceCut <= 5 ? 'GREEN' : daysSinceCut <= 20 ? 'YELLOW' : 'RED'
    };
};

// Get all cards with recommendation status
router.get('/', async (req, res) => {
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
        res.status(500).json({ error: err.message });
    }
});

// Add a new card
router.post('/', async (req, res) => {
    try {
        const { name, bank, last_digits, cut_day, payment_day, payment_type = 'fixed', available_limit = 0 } = req.body;
        const [result] = await db.query(
            `INSERT INTO cards (name, bank, last_digits, cut_day, payment_day, payment_type, available_limit) VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [name, bank, last_digits, cut_day, payment_day, payment_type, available_limit]
        );
        res.status(201).json({ id: result.insertId });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Delete a card
router.delete('/:id', async (req, res) => {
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
        res.status(500).json({ error: err.message });
    } finally {
        conn.release();
    }
});

// Edit a card
router.put('/:id', async (req, res) => {
    try {
        const { name, bank, last_digits, cut_day, payment_day, payment_type = 'fixed', available_limit = 0 } = req.body;
        const cardId = req.params.id;
        await db.query(
            `UPDATE cards SET name = ?, bank = ?, last_digits = ?, cut_day = ?, payment_day = ?, payment_type = ?, available_limit = ? WHERE id = ?`,
            [name, bank, last_digits, cut_day, payment_day, payment_type, available_limit, cardId]
        );
        res.json({ message: 'Card updated' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Pay card in full
router.post('/:id/pay', async (req, res) => {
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
        res.status(500).json({ error: err.message });
    } finally {
        conn.release();
    }
});

module.exports = router;
