const express = require('express');
const cors = require('cors');
const path = require('path');
const cardsRouter = require('./routes/cards');
const expensesRouter = require('./routes/expenses');
const productsRouter = require('./routes/products');
const clientsRouter = require('./routes/clients');
const salesRouter = require('./routes/sales');
const authRouter = require('./routes/auth');
const authenticateToken = require('./middleware/auth');
const whatsappClient = require('./whatsappClient'); // Initializes the bot
const crypto = require('crypto');
const dumpDb = require('./dumpDb');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 5000;
const exportToken = crypto.randomBytes(16).toString('hex');

app.use(cors());
app.use(express.json());

// Serve static files from the React app if they exist in the 'public' folder (for production deployment)
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/auth', authRouter);

// Apply authentication middleware to all other routes
app.use('/api/cards', authenticateToken, cardsRouter);
app.use('/api/expenses', authenticateToken, expensesRouter);
app.use('/api/products', authenticateToken, productsRouter);
app.use('/api/clients', authenticateToken, clientsRouter);
app.use('/api/sales', authenticateToken, salesRouter);

app.get('/api/export-db', async (req, res) => {
    if (req.query.token !== exportToken) {
        return res.status(403).send('Forbidden: Invalid or missing token');
    }
    try {
        const sql = await dumpDb(db);
        res.setHeader('Content-disposition', 'attachment; filename=database_dump.sql');
        res.setHeader('Content-type', 'text/plain');
        res.send(sql);
    } catch (err) {
        console.error('Error exporting database:', err);
        res.status(500).send('Error exporting database');
    }
});

// Catch-all route to serve the React index.html for non-API requests
app.use((req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`\n--- DATABASE EXPORT LINK ---`);
    console.log(`To download the database script, visit:`);
    console.log(`http://localhost:${PORT}/api/export-db?token=${exportToken}`);
    console.log(`----------------------------\n`);
});
