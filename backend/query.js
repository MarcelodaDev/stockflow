const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const dbPath = path.resolve(__dirname, 'tarjetas.sqlite');

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database', err.message);
        process.exit(1);
    }
    
    db.all(`
        SELECT e.id, e.amount, e.purchase_date, e.estimated_payment_date, e.is_paid, c.name, c.cut_day, c.payment_day
        FROM expenses e 
        JOIN cards c ON e.card_id = c.id 
        WHERE c.name = 'Compartida'
    `, [], (err, rows) => {
        if (err) {
            console.error(err);
        } else {
            console.log(JSON.stringify(rows, null, 2));
        }
        process.exit(0);
    });
});
