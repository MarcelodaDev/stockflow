const config = require('./config');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const fs = require('fs');

const authenticateToken = require('./middleware/auth');
const { ROLES: R, ALL, requireRole, requireAccess } = require('./middleware/rbac');
const errorHandler = require('./middleware/errorHandler');

const authRouter = require('./routes/auth');
const cardsRouter = require('./routes/cards');
const expensesRouter = require('./routes/expenses');
const productsRouter = require('./routes/products');
const clientsRouter = require('./routes/clients');
const salesRouter = require('./routes/sales');
const usersRouter = require('./routes/users');
const dashboardRouter = require('./routes/dashboard');
const reportsRouter = require('./routes/reports');

require('./whatsappClient'); // no-op unless ENABLE_WHATSAPP=true
const seed = require('./seed');

const app = express();
app.disable('x-powered-by');

app.use(helmet({ contentSecurityPolicy: false }));

app.use(
    cors({
        origin(origin, callback) {
            // Same-origin requests (and curl) send no Origin header.
            if (!origin) return callback(null, true);
            if (config.CORS_ORIGIN.includes(origin)) return callback(null, true);
            if (config.NODE_ENV !== 'production' && /^http:\/\/localhost:\d+$/.test(origin)) {
                return callback(null, true);
            }
            return callback(new Error('Origen no permitido por CORS'));
        },
    })
);

app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', uptime: process.uptime() });
});

app.use('/api/auth', authRouter);

// Permission matrix. requireAccess(readers, writers) lets read-only users browse
// without being able to mutate.
app.use('/api/products', authenticateToken, requireAccess(ALL, [R.ADMIN, R.VENDEDOR]), productsRouter);
app.use('/api/clients', authenticateToken, requireAccess(ALL, [R.ADMIN, R.VENDEDOR]), clientsRouter);
app.use('/api/sales', authenticateToken, requireAccess(ALL, [R.ADMIN, R.VENDEDOR]), salesRouter);
app.use('/api/cards', authenticateToken, requireAccess([R.ADMIN], [R.ADMIN]), cardsRouter);
app.use('/api/expenses', authenticateToken, requireAccess([R.ADMIN], [R.ADMIN]), expensesRouter);
app.use('/api/dashboard', authenticateToken, requireAccess(ALL, []), dashboardRouter);
app.use('/api/reports', authenticateToken, requireAccess(ALL, [R.ADMIN]), reportsRouter);
app.use('/api/users', authenticateToken, requireRole(R.ADMIN), usersRouter);

// Unknown API routes must return JSON, not the SPA shell.
app.use('/api', (req, res) => {
    res.status(404).json({ error: 'Endpoint no encontrado', code: 'NOT_FOUND' });
});

// The admin panel build is copied here at deploy time (see Dockerfile).
const publicDir = path.join(__dirname, 'public');
const indexHtml = path.join(publicDir, 'index.html');

app.use(express.static(publicDir));
app.use((req, res) => {
    if (fs.existsSync(indexHtml)) return res.sendFile(indexHtml);
    res.status(404).json({ error: 'No encontrado', code: 'NOT_FOUND' });
});

app.use(errorHandler);

async function start() {
    if (config.SEED_ON_BOOT) {
        try {
            await seed();
        } catch (err) {
            console.error('No se pudo ejecutar el seed inicial:', err.message);
        }
    }

    app.listen(config.PORT, () => {
        console.log(`StockFlow API escuchando en el puerto ${config.PORT} (${config.NODE_ENV})`);
    });
}

start();
