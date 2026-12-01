const bcrypt = require('bcryptjs');
const db = require('./db');

const USERS = [
    { username: 'admin', password: 'admin123', role: 'admin' },
    { username: 'vendedor', password: 'vendedor123', role: 'vendedor' },
    { username: 'demo', password: 'demo123', role: 'lectura' },
];

const CARDS = [
    { name: 'Visa Personal', bank: 'Banco Pichincha', last_digits: '4821', cut_day: 15, payment_day: 5, available_limit: 3000 },
    { name: 'Mastercard Negocio', bank: 'Banco Guayaquil', last_digits: '7412', cut_day: 20, payment_day: 10, available_limit: 5000 },
    { name: 'Diners Club', bank: 'Banco Pichincha', last_digits: '3390', cut_day: 28, payment_day: 18, available_limit: 2000 },
];

const PRODUCTS = [
    { name: 'Whey Protein 2 lb', brand: 'Hoch Sport', category: 'Proteínas', stock: 24, purchase_price: 28, sale_price: 42, vfi: 1.5 },
    { name: 'Isolate Premium 2 lb', brand: 'Hoch Sport', category: 'Proteínas', stock: 15, purchase_price: 34, sale_price: 52, vfi: 1.8 },
    { name: 'Creatina Monohidratada 300 g', brand: 'Nutrex', category: 'Creatinas', stock: 30, purchase_price: 16, sale_price: 26, vfi: 1 },
    { name: 'Creatina XS 300 g', brand: 'Dragon Pharma', category: 'Creatinas', stock: 18, purchase_price: 18, sale_price: 29, vfi: 1 },
    { name: 'Pre-entreno Psychotic', brand: 'Insane Labz', category: 'Pre-entrenos', stock: 12, purchase_price: 22, sale_price: 38, vfi: 1.2 },
    { name: 'Omega 3 180 caps', brand: 'VivaNaturals', category: 'Vitaminas', stock: 20, purchase_price: 48, sale_price: 80, vfi: 2 },
    { name: 'Selenio 60 caps', brand: 'Thorne', category: 'Vitaminas', stock: 14, purchase_price: 17, sale_price: 28, vfi: 0.8 },
    { name: 'Magnesio Citrato 60 caps', brand: 'Windmill', category: 'Vitaminas', stock: 22, purchase_price: 11, sale_price: 19, vfi: 0.6 },
    { name: 'Protein Crisp Bar 45 g', brand: 'Integral Médica', category: 'Snacks', stock: 60, purchase_price: 1.8, sale_price: 3.5, vfi: 0.1 },
    { name: 'BCAA 300 g', brand: 'Nutrex', category: 'Aminoácidos', stock: 16, purchase_price: 20, sale_price: 33, vfi: 1 },
    { name: 'Glutamina 300 g', brand: 'Dragon Pharma', category: 'Aminoácidos', stock: 10, purchase_price: 19, sale_price: 31, vfi: 1 },
    { name: 'Shaker 600 ml', brand: 'Genérico', category: 'Accesorios', stock: 40, purchase_price: 2.5, sale_price: 6, vfi: 0.2 },
];

const CLIENTS = [
    { name: 'Andrés Villacís', contact: '0987654321', notes: 'Compra recurrente de proteína' },
    { name: 'María Cadena', contact: '0991234567', notes: 'Prefiere entrega en gimnasio' },
    { name: 'Jonathan Pérez', contact: '0976543210', notes: '' },
    { name: 'Gabriela Salazar', contact: '0965432109', notes: 'Cliente mayorista' },
    { name: 'Luis Tapia', contact: '0954321098', notes: '' },
    { name: 'Daniela Moreno', contact: '0943210987', notes: 'Pide envío a Ambato' },
    { name: 'Kevin Ruiz', contact: '0932109876', notes: '' },
    { name: 'Paola Chávez', contact: '0921098765', notes: 'Paga con transferencia' },
];

const unitProfit = (p) => p.sale_price - p.purchase_price - (p.vfi || 0);

function isoDate(daysAgo) {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    return d.toISOString().split('T')[0];
}

function isoDateTime(daysAgo) {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    d.setHours(9 + (daysAgo % 10), (daysAgo * 7) % 60, 0, 0);
    return d.toISOString().slice(0, 19).replace('T', ' ');
}

async function seed() {
    const [rows] = await db.query('SELECT COUNT(*) as count FROM users');
    if (rows[0].count > 0) return false;

    const conn = await db.getConnection();
    await conn.beginTransaction();

    try {
        for (const u of USERS) {
            const hash = bcrypt.hashSync(u.password, bcrypt.genSaltSync(10));
            await conn.query('INSERT INTO users (username, password, role) VALUES (?, ?, ?)', [
                u.username,
                hash,
                u.role,
            ]);
        }

        for (const c of CARDS) {
            await conn.query(
                `INSERT INTO cards (name, bank, last_digits, cut_day, payment_day, payment_type, available_limit)
                 VALUES (?, ?, ?, ?, ?, 'fixed', ?)`,
                [c.name, c.bank, c.last_digits, c.cut_day, c.payment_day, c.available_limit]
            );
        }

        const productIds = [];
        for (const p of PRODUCTS) {
            const [res] = await conn.query(
                `INSERT INTO products (name, brand, category, stock, purchase_price, sale_price, vfi)
                 VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [p.name, p.brand, p.category, p.stock, p.purchase_price, p.sale_price, p.vfi]
            );
            productIds.push(res.insertId);
        }

        const clientIds = [];
        for (const c of CLIENTS) {
            const [res] = await conn.query('INSERT INTO clients (name, contact, notes) VALUES (?, ?, ?)', [
                c.name,
                c.contact,
                c.notes,
            ]);
            clientIds.push(res.insertId);
        }

        // Restock expenses charged to cards, spread across the last 90 days.
        for (let i = 0; i < 10; i++) {
            const daysAgo = 88 - i * 8;
            const product = PRODUCTS[i % PRODUCTS.length];
            const qty = 5 + (i % 4) * 3;
            await conn.query(
                `INSERT INTO expenses (card_id, amount, description, purchase_date, estimated_payment_date, is_paid, product_id, quantity)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    (i % CARDS.length) + 1,
                    Number((product.purchase_price * qty).toFixed(2)),
                    `Reabastecimiento: ${product.name}`,
                    isoDate(daysAgo),
                    isoDate(daysAgo - 30),
                    daysAgo > 40 ? 1 : 0,
                    productIds[i % productIds.length],
                    qty,
                ]
            );
        }

        // ~45 sales spread over 90 days so the dashboard charts have a real curve.
        // Weekend days get more volume, and recent weeks trend slightly up.
        let saleCount = 0;
        for (let daysAgo = 89; daysAgo >= 0; daysAgo--) {
            const weekday = new Date(Date.now() - daysAgo * 86400000).getDay();
            const isWeekend = weekday === 0 || weekday === 6;
            const recencyBoost = daysAgo < 30 ? 1 : 0;
            const salesToday = (daysAgo * 7 + weekday) % (isWeekend ? 2 : 3) === 0 ? 1 + recencyBoost : 0;

            for (let s = 0; s < salesToday; s++) {
                const itemCount = 1 + ((daysAgo + s) % 3);
                const items = [];
                let total = 0;
                let profit = 0;

                for (let k = 0; k < itemCount; k++) {
                    const pIdx = (daysAgo * 3 + s * 5 + k * 7) % PRODUCTS.length;
                    if (items.some((it) => it.pIdx === pIdx)) continue;
                    const product = PRODUCTS[pIdx];
                    const qty = 1 + ((daysAgo + k) % 3);
                    items.push({ pIdx, qty, product });
                    total += product.sale_price * qty;
                    profit += unitProfit(product) * qty;
                }
                if (items.length === 0) continue;

                const clientIdx = (daysAgo + s) % clientIds.length;
                const shipping =
                    (daysAgo + s) % 4 === 0
                        ? JSON.stringify({ type: 'envio', city: 'Ambato', address: 'Av. Cevallos y Mera', dni: '1804567890' })
                        : JSON.stringify({ type: 'entrega', place: 'Gimnasio Riobamba' });

                const [saleRes] = await conn.query(
                    `INSERT INTO sales (product_id, client_id, quantity, description, sale_date, total_price, profit, shipping_details)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                    [
                        productIds[items[0].pIdx],
                        clientIds[clientIdx],
                        items.reduce((sum, it) => sum + it.qty, 0),
                        null,
                        isoDateTime(daysAgo),
                        Number(total.toFixed(2)),
                        Number(profit.toFixed(2)),
                        shipping,
                    ]
                );

                for (const it of items) {
                    await conn.query(
                        `INSERT INTO sale_items (sale_id, product_id, quantity, unit_price, unit_profit)
                         VALUES (?, ?, ?, ?, ?)`,
                        [
                            saleRes.insertId,
                            productIds[it.pIdx],
                            it.qty,
                            it.product.sale_price,
                            Number(unitProfit(it.product).toFixed(2)),
                        ]
                    );
                }
                saleCount++;
            }
        }

        await conn.commit();
        console.log(`Base de datos inicializada: ${USERS.length} usuarios, ${PRODUCTS.length} productos, ${saleCount} ventas.`);
        return true;
    } catch (err) {
        await conn.rollback();
        throw err;
    } finally {
        conn.release();
    }
}

module.exports = seed;

if (require.main === module) {
    seed()
        .then((didSeed) => {
            console.log(didSeed ? 'Seed completado.' : 'La base ya tenía datos; no se hizo nada.');
            process.exit(0);
        })
        .catch((err) => {
            console.error('Error en el seed:', err);
            process.exit(1);
        });
}
