const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const { DB_FILE } = require('./config');

fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });

const sqlite = new Database(DB_FILE);
sqlite.pragma('journal_mode = WAL');
sqlite.pragma('foreign_keys = ON');

// better-sqlite3 only binds numbers, strings, bigints, buffers and null. mysql2 was
// more permissive, and the route handlers rely on that — they pass optional fields
// through as undefined and booleans straight from req.body.
function normalizeParams(params) {
    return params.map((p) => {
        if (p === undefined) return null;
        if (typeof p === 'boolean') return p ? 1 : 0;
        if (p instanceof Date) return p.toISOString();
        return p;
    });
}

// Mirrors mysql2's `const [rows] = await db.query(sql, params)` so the six route
// files keep working unchanged.
function run(sql, params = []) {
    const stmt = sqlite.prepare(sql);
    const bound = normalizeParams(Array.isArray(params) ? params : [params]);

    if (stmt.reader) return [stmt.all(...bound), []];

    const info = stmt.run(...bound);
    return [{ insertId: Number(info.lastInsertRowid), affectedRows: info.changes }, []];
}

// The guards matter: several handlers roll back and return inside the try, then the
// outer catch rolls back again. mysql2 tolerated the redundant call; SQLite throws.
function makeConnection() {
    return {
        query: async (sql, params) => run(sql, params),
        beginTransaction: async () => {
            if (!sqlite.inTransaction) sqlite.prepare('BEGIN').run();
        },
        commit: async () => {
            if (sqlite.inTransaction) sqlite.prepare('COMMIT').run();
        },
        rollback: async () => {
            if (sqlite.inTransaction) sqlite.prepare('ROLLBACK').run();
        },
        release: () => {},
    };
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS cards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    bank TEXT NOT NULL,
    last_digits TEXT,
    cut_day INTEGER NOT NULL,
    payment_day INTEGER NOT NULL,
    payment_type TEXT DEFAULT 'fixed',
    available_limit REAL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'lectura' CHECK (role IN ('admin', 'vendedor', 'lectura')),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    brand TEXT,
    category TEXT,
    stock INTEGER DEFAULT 0,
    purchase_price REAL NOT NULL,
    sale_price REAL NOT NULL,
    vfi REAL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS clients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    contact TEXT,
    notes TEXT
);

CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    card_id INTEGER,
    amount REAL NOT NULL,
    description TEXT,
    purchase_date TEXT NOT NULL,
    estimated_payment_date TEXT,
    is_paid INTEGER NOT NULL DEFAULT 0,
    product_id INTEGER,
    quantity INTEGER,
    FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER,
    client_id INTEGER,
    quantity INTEGER,
    description TEXT,
    sale_date TEXT NOT NULL,
    total_price REAL NOT NULL,
    profit REAL NOT NULL,
    shipping_details TEXT,
    FOREIGN KEY (product_id) REFERENCES products(id),
    FOREIGN KEY (client_id) REFERENCES clients(id)
);

CREATE TABLE IF NOT EXISTS sale_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sale_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price REAL NOT NULL,
    unit_profit REAL NOT NULL,
    FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_sale_items_sale ON sale_items(sale_id);
CREATE INDEX IF NOT EXISTS idx_sales_date ON sales(sale_date);
CREATE INDEX IF NOT EXISTS idx_expenses_card ON expenses(card_id);
`;

sqlite.exec(SCHEMA);

module.exports = {
    query: async (sql, params) => run(sql, params),
    getConnection: async () => makeConnection(),
    raw: sqlite,
};
