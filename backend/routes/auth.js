const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const db = require('../db');
const config = require('../config');
const authenticateToken = require('../middleware/auth');
const { HttpError } = require('../middleware/errorHandler');

// Hashing a dummy password on the miss path keeps response time constant, so the
// endpoint doesn't leak which usernames exist.
const DUMMY_HASH = bcrypt.hashSync('placeholder', 10);

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Demasiados intentos de inicio de sesión. Intenta de nuevo en 15 minutos.', code: 'RATE_LIMITED' },
});

router.post('/login', loginLimiter, async (req, res, next) => {
    try {
        const { username, password } = req.body || {};

        if (!username || !password) {
            throw new HttpError(400, 'Usuario y contraseña son requeridos', 'MISSING_CREDENTIALS');
        }

        const [users] = await db.query('SELECT id, username, password, role FROM users WHERE username = ?', [
            username,
        ]);
        const user = users[0];

        const valid = user
            ? bcrypt.compareSync(password, user.password)
            : (bcrypt.compareSync(password, DUMMY_HASH), false);

        if (!valid) {
            throw new HttpError(401, 'Credenciales inválidas', 'INVALID_CREDENTIALS');
        }

        const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, config.JWT_SECRET, {
            expiresIn: config.JWT_EXPIRES_IN,
        });

        res.json({
            token,
            user: { id: user.id, username: user.username, role: user.role },
        });
    } catch (err) {
        next(err);
    }
});

router.get('/me', authenticateToken, async (req, res, next) => {
    try {
        const [rows] = await db.query('SELECT id, username, role, created_at FROM users WHERE id = ?', [
            req.user.id,
        ]);
        if (rows.length === 0) {
            throw new HttpError(401, 'Usuario no encontrado', 'USER_NOT_FOUND');
        }
        res.json(rows[0]);
    } catch (err) {
        next(err);
    }
});

router.put('/me/password', authenticateToken, async (req, res, next) => {
    try {
        const { current_password, new_password } = req.body || {};

        if (!current_password || !new_password) {
            throw new HttpError(400, 'Contraseña actual y nueva son requeridas', 'MISSING_FIELDS');
        }
        if (String(new_password).length < 8) {
            throw new HttpError(400, 'La nueva contraseña debe tener al menos 8 caracteres', 'PASSWORD_TOO_SHORT');
        }

        const [rows] = await db.query('SELECT password FROM users WHERE id = ?', [req.user.id]);
        if (rows.length === 0) {
            throw new HttpError(401, 'Usuario no encontrado', 'USER_NOT_FOUND');
        }
        if (!bcrypt.compareSync(current_password, rows[0].password)) {
            throw new HttpError(400, 'La contraseña actual no es correcta', 'WRONG_PASSWORD');
        }

        const hash = bcrypt.hashSync(new_password, bcrypt.genSaltSync(10));
        await db.query('UPDATE users SET password = ? WHERE id = ?', [hash, req.user.id]);

        res.json({ message: 'Contraseña actualizada' });
    } catch (err) {
        next(err);
    }
});

module.exports = router;
