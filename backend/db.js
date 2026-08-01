const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'stockflow_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    dateStrings: true, // Returns dates as strings, matching SQLite's previous behavior
    decimalNumbers: true // Parses DECIMAL and NUMERIC columns as JavaScript numbers
});

// Initialize database tables
const initDb = async () => {
    try {
        // Create Cards table
        await pool.query(`CREATE TABLE IF NOT EXISTS cards (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            bank VARCHAR(255) NOT NULL,
            last_digits VARCHAR(50),
            cut_day INT NOT NULL,
            payment_day INT NOT NULL,
            payment_type VARCHAR(50) DEFAULT 'fixed',
            available_limit DECIMAL(10,2) DEFAULT 0
        )`);

        // Create Users table
        await pool.query(`CREATE TABLE IF NOT EXISTS users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            username VARCHAR(255) UNIQUE NOT NULL,
            password VARCHAR(255) NOT NULL
        )`);

        // Insert default admin user if missing
        const [users] = await pool.query("SELECT COUNT(*) as count FROM users");
        if (users[0].count === 0) {
            const bcrypt = require('bcryptjs');
            const salt = bcrypt.genSaltSync(10);
            const hash = bcrypt.hashSync('admin123', salt);
            await pool.query("INSERT INTO users (username, password) VALUES (?, ?)", ['admin', hash]);
        }

        // Create Expenses table
        await pool.query(`CREATE TABLE IF NOT EXISTS expenses (
            id INT AUTO_INCREMENT PRIMARY KEY,
            card_id INT,
            amount DECIMAL(10,2) NOT NULL,
            description TEXT,
            purchase_date DATE NOT NULL,
            estimated_payment_date DATE,
            is_paid TINYINT(1) DEFAULT 0,
            product_id INT,
            quantity INT,
            FOREIGN KEY(card_id) REFERENCES cards(id) ON DELETE CASCADE
        )`);

        // Create Products table
        await pool.query(`CREATE TABLE IF NOT EXISTS products (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            brand VARCHAR(255),
            category VARCHAR(255),
            stock INT DEFAULT 0,
            purchase_price DECIMAL(10,2) NOT NULL,
            sale_price DECIMAL(10,2) NOT NULL,
            vfi DECIMAL(10,2) DEFAULT 0
        )`);

        // Create Clients table
        await pool.query(`CREATE TABLE IF NOT EXISTS clients (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            contact VARCHAR(255),
            notes TEXT
        )`);

        // Create Sales table
        await pool.query(`CREATE TABLE IF NOT EXISTS sales (
            id INT AUTO_INCREMENT PRIMARY KEY,
            product_id INT,
            client_id INT,
            quantity INT,
            description TEXT,
            sale_date DATETIME NOT NULL,
            total_price DECIMAL(10,2) NOT NULL,
            profit DECIMAL(10,2) NOT NULL,
            shipping_details TEXT,
            FOREIGN KEY(product_id) REFERENCES products(id),
            FOREIGN KEY(client_id) REFERENCES clients(id)
        )`);

        // Create Sale Items table
        await pool.query(`CREATE TABLE IF NOT EXISTS sale_items (
            id INT AUTO_INCREMENT PRIMARY KEY,
            sale_id INT NOT NULL,
            product_id INT NOT NULL,
            quantity INT NOT NULL,
            unit_price DECIMAL(10,2) NOT NULL,
            unit_profit DECIMAL(10,2) NOT NULL,
            FOREIGN KEY(sale_id) REFERENCES sales(id) ON DELETE CASCADE,
            FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE
        )`);

        console.log('Connected to MySQL and initialized tables.');
    } catch (err) {
        console.error('Error initializing MySQL database:', err.message);
    }
};

initDb();

module.exports = pool;
