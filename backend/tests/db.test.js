const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const os = require('os');
const fs = require('fs');

// The adapter reads config at import time, so both must be set before requiring it.
process.env.JWT_SECRET = 'test-secret-not-used-for-signing';
process.env.DB_FILE = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'stockflow-test-')), 'test.sqlite');

const db = require('../db');

test('query devuelve [rows] como mysql2 para SELECT', async () => {
    const [rows] = await db.query('SELECT 1 as uno');
    assert.deepStrictEqual(rows, [{ uno: 1 }]);
});

test('INSERT devuelve insertId y affectedRows', async () => {
    const [result] = await db.query('INSERT INTO clients (name, contact) VALUES (?, ?)', ['Ana', '0999']);

    assert.strictEqual(typeof result.insertId, 'number');
    assert.ok(result.insertId > 0);
    assert.strictEqual(result.affectedRows, 1);
});

test('undefined se convierte a NULL en vez de lanzar', async () => {
    // better-sqlite3 rejects undefined; mysql2 accepted it, and the route handlers
    // pass optional fields through untouched.
    const [result] = await db.query('INSERT INTO clients (name, contact, notes) VALUES (?, ?, ?)', [
        'Sin contacto',
        undefined,
        undefined,
    ]);

    const [rows] = await db.query('SELECT contact, notes FROM clients WHERE id = ?', [result.insertId]);
    assert.strictEqual(rows[0].contact, null);
    assert.strictEqual(rows[0].notes, null);
});

test('los booleanos se convierten a 0/1', async () => {
    const [result] = await db.query(
        'INSERT INTO expenses (amount, purchase_date, is_paid) VALUES (?, ?, ?)',
        [10.5, '2026-01-01', true]
    );

    const [rows] = await db.query('SELECT is_paid FROM expenses WHERE id = ?', [result.insertId]);
    assert.strictEqual(rows[0].is_paid, 1);
});

test('los REAL vuelven como números, no como texto', async () => {
    const [result] = await db.query(
        'INSERT INTO products (name, purchase_price, sale_price, vfi) VALUES (?, ?, ?, ?)',
        ['Test', 10.25, 20.5, 1.75]
    );

    const [rows] = await db.query('SELECT purchase_price, sale_price FROM products WHERE id = ?', [
        result.insertId,
    ]);
    assert.strictEqual(typeof rows[0].purchase_price, 'number');
    assert.strictEqual(rows[0].sale_price, 20.5);
});

test('el rollback deshace la transacción', async () => {
    const conn = await db.getConnection();
    await conn.beginTransaction();
    await conn.query('INSERT INTO clients (name) VALUES (?)', ['Se descarta']);
    await conn.rollback();
    conn.release();

    const [rows] = await db.query('SELECT COUNT(*) as count FROM clients WHERE name = ?', ['Se descarta']);
    assert.strictEqual(rows[0].count, 0);
});

test('un segundo rollback no lanza excepción', async () => {
    // Several handlers roll back inside the try and again in the outer catch. mysql2
    // tolerated the redundant call; raw SQLite throws "no transaction is active".
    const conn = await db.getConnection();
    await conn.beginTransaction();
    await conn.query('INSERT INTO clients (name) VALUES (?)', ['Doble rollback']);
    await conn.rollback();

    await assert.doesNotReject(() => conn.rollback());
    conn.release();
});

test('un commit tras rollback no lanza excepción', async () => {
    const conn = await db.getConnection();
    await conn.beginTransaction();
    await conn.rollback();

    await assert.doesNotReject(() => conn.commit());
    conn.release();
});

test('el rol tiene una restricción CHECK', async () => {
    await assert.rejects(
        () => db.query('INSERT INTO users (username, password, role) VALUES (?, ?, ?)', ['x', 'y', 'superadmin']),
        /CHECK/i
    );
});

test('las claves foráneas están activas', async () => {
    const [result] = await db.query('INSERT INTO products (name, purchase_price, sale_price) VALUES (?, ?, ?)', [
        'Con venta',
        1,
        2,
    ]);
    const [sale] = await db.query(
        'INSERT INTO sales (product_id, quantity, sale_date, total_price, profit) VALUES (?, ?, ?, ?, ?)',
        [result.insertId, 1, '2026-01-01', 2, 1]
    );
    await db.query(
        'INSERT INTO sale_items (sale_id, product_id, quantity, unit_price, unit_profit) VALUES (?, ?, ?, ?, ?)',
        [sale.insertId, result.insertId, 1, 2, 1]
    );

    await assert.rejects(
        () => db.query('DELETE FROM products WHERE id = ?', [result.insertId]),
        /FOREIGN KEY/i
    );
});
