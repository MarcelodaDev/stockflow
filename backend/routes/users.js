const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../db');
const { ROLES } = require('../middleware/rbac');
const { HttpError } = require('../middleware/errorHandler');

const VALID_ROLES = Object.values(ROLES);

async function countAdmins() {
    const [rows] = await db.query("SELECT COUNT(*) as count FROM users WHERE role = 'admin'");
    return rows[0].count;
}

router.get('/', async (req, res, next) => {
    try {
        const [rows] = await db.query('SELECT id, username, role, created_at FROM users ORDER BY id');
        res.json(rows);
    } catch (err) {
        next(err);
    }
});

router.post('/', async (req, res, next) => {
    try {
        const { username, password, role } = req.body || {};

        if (!username || !password) {
            throw new HttpError(400, 'Usuario y contraseña son requeridos', 'MISSING_FIELDS');
        }
        if (String(username).trim().length < 3) {
            throw new HttpError(400, 'El usuario debe tener al menos 3 caracteres', 'USERNAME_TOO_SHORT');
        }
        if (String(password).length < 8) {
            throw new HttpError(400, 'La contraseña debe tener al menos 8 caracteres', 'PASSWORD_TOO_SHORT');
        }
        if (!VALID_ROLES.includes(role)) {
            throw new HttpError(400, `Rol inválido. Debe ser uno de: ${VALID_ROLES.join(', ')}`, 'INVALID_ROLE');
        }

        const hash = bcrypt.hashSync(password, bcrypt.genSaltSync(10));
        const [result] = await db.query('INSERT INTO users (username, password, role) VALUES (?, ?, ?)', [
            String(username).trim(),
            hash,
            role,
        ]);

        res.status(201).json({ id: result.insertId, username: String(username).trim(), role });
    } catch (err) {
        next(err);
    }
});

router.put('/:id', async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        const { role, password } = req.body || {};

        if (!Number.isInteger(id)) throw new HttpError(400, 'ID inválido', 'INVALID_ID');

        const [rows] = await db.query('SELECT id, role FROM users WHERE id = ?', [id]);
        if (rows.length === 0) throw new HttpError(404, 'Usuario no encontrado', 'NOT_FOUND');
        const target = rows[0];

        if (role !== undefined) {
            if (!VALID_ROLES.includes(role)) {
                throw new HttpError(400, `Rol inválido. Debe ser uno de: ${VALID_ROLES.join(', ')}`, 'INVALID_ROLE');
            }
            // Without these two guards a single click can lock everyone out of a
            // deployment you cannot SSH into.
            if (id === req.user.id && role !== ROLES.ADMIN) {
                throw new HttpError(400, 'No puedes cambiar tu propio rol', 'SELF_DEMOTE');
            }
            if (target.role === ROLES.ADMIN && role !== ROLES.ADMIN && (await countAdmins()) <= 1) {
                throw new HttpError(400, 'Debe existir al menos un administrador', 'LAST_ADMIN');
            }
            await db.query('UPDATE users SET role = ? WHERE id = ?', [role, id]);
        }

        if (password !== undefined) {
            if (String(password).length < 8) {
                throw new HttpError(400, 'La contraseña debe tener al menos 8 caracteres', 'PASSWORD_TOO_SHORT');
            }
            const hash = bcrypt.hashSync(password, bcrypt.genSaltSync(10));
            await db.query('UPDATE users SET password = ? WHERE id = ?', [hash, id]);
        }

        const [updated] = await db.query('SELECT id, username, role, created_at FROM users WHERE id = ?', [id]);
        res.json(updated[0]);
    } catch (err) {
        next(err);
    }
});

router.delete('/:id', async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id)) throw new HttpError(400, 'ID inválido', 'INVALID_ID');

        if (id === req.user.id) {
            throw new HttpError(400, 'No puedes eliminar tu propia cuenta', 'SELF_DELETE');
        }

        const [rows] = await db.query('SELECT role FROM users WHERE id = ?', [id]);
        if (rows.length === 0) throw new HttpError(404, 'Usuario no encontrado', 'NOT_FOUND');

        if (rows[0].role === ROLES.ADMIN && (await countAdmins()) <= 1) {
            throw new HttpError(400, 'Debe existir al menos un administrador', 'LAST_ADMIN');
        }

        await db.query('DELETE FROM users WHERE id = ?', [id]);
        res.status(204).end();
    } catch (err) {
        next(err);
    }
});

module.exports = router;
