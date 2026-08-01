const sqlite3 = require('sqlite3').verbose();
const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const sqlitePath = path.resolve(__dirname, '../tarjetas.sqlite');

const migrate = async () => {
    console.log('Starting data migration from SQLite to MySQL...');

    // Connect to SQLite
    const sqliteDb = new sqlite3.Database(sqlitePath, sqlite3.OPEN_READONLY, (err) => {
        if (err) {
            console.error('Error opening SQLite database. Make sure tarjetas.sqlite exists.', err.message);
            process.exit(1);
        }
    });

    const getSqliteRows = (table) => {
        return new Promise((resolve, reject) => {
            sqliteDb.all(`SELECT * FROM ${table}`, [], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });
    };

    try {
        // Connect to MySQL (assuming db.js has already initialized the tables)
        const mysqlPool = mysql.createPool({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            database: process.env.DB_NAME || 'stockflow_db',
            waitForConnections: true,
            connectionLimit: 5,
            queueLimit: 0,
            dateStrings: true
        });

        // Test connection
        await mysqlPool.query("SELECT 1");
        console.log('Connected to MySQL successfully.');

        // Disable foreign key checks during migration so insertion order matters less
        await mysqlPool.query('SET FOREIGN_KEY_CHECKS=0');

        const tables = ['cards', 'users', 'expenses', 'products', 'clients', 'sales', 'sale_items'];

        for (const table of tables) {
            console.log(`Migrating table: ${table}...`);
            const rows = await getSqliteRows(table);
            
            if (rows.length === 0) {
                console.log(`  -> 0 rows found. Skipping.`);
                continue;
            }

            // Clear table before inserting to prevent duplicate keys if script is run multiple times
            await mysqlPool.query(`TRUNCATE TABLE \`${table}\``);

            for (const row of rows) {
                const keys = Object.keys(row);
                const values = Object.values(row);
                
                const columnsLiteral = keys.map(k => `\`${k}\``).join(', ');
                const placeholders = keys.map(() => '?').join(', ');
                
                await mysqlPool.query(
                    `INSERT INTO \`${table}\` (${columnsLiteral}) VALUES (${placeholders})`,
                    values
                );
            }
            console.log(`  -> Migrated ${rows.length} rows to ${table}.`);
        }

        await mysqlPool.query('SET FOREIGN_KEY_CHECKS=1');

        console.log('\nMigration completed successfully!');
        process.exit(0);

    } catch (err) {
        console.error('Migration failed:', err);
        process.exit(1);
    }
};

migrate();
