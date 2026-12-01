const express = require('express');
const router = express.Router();
const db = require('../db');

// Get all clients
router.get('/', async (req, res, next) => {
    try {
        const [rows] = await db.query('SELECT * FROM clients ORDER BY name ASC');
        res.json(rows);
    } catch (err) {
        next(err);
    }
});

// Add a new client
router.post('/', async (req, res, next) => {
    try {
        const { name, contact, notes } = req.body;
        const [result] = await db.query(
            `INSERT INTO clients (name, contact, notes) VALUES (?, ?, ?)`,
            [name, contact, notes]
        );
        res.status(201).json({ id: result.insertId });
    } catch (err) {
        next(err);
    }
});

// Edit a client
router.put('/:id', async (req, res, next) => {
    try {
        const { name, contact, notes } = req.body;
        const clientId = req.params.id;
        await db.query(
            `UPDATE clients SET name = ?, contact = ?, notes = ? WHERE id = ?`,
            [name, contact, notes, clientId]
        );
        res.json({ message: 'Client updated' });
    } catch (err) {
        next(err);
    }
});

// Delete a client
router.delete('/:id', async (req, res, next) => {
    try {
        const clientId = req.params.id;
        await db.query('DELETE FROM clients WHERE id = ?', [clientId]);
        res.json({ message: 'Client deleted' });
    } catch (err) {
        next(err);
    }
});

module.exports = router;
