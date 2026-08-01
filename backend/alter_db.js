const pool = require('./db');

async function run() {
    try {
        await pool.query('ALTER TABLE expenses MODIFY card_id INT NULL');
        console.log("Success: card_id is now nullable.");
    } catch (e) {
        console.error("Error:", e);
    }
    process.exit(0);
}

run();
