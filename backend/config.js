const path = require('path');
require('dotenv').config();

function required(name, hint) {
    const value = process.env[name];
    if (!value) {
        throw new Error(`Falta la variable de entorno ${name}.\n${hint}`);
    }
    return value;
}

const JWT_SECRET = required(
    'JWT_SECRET',
    'Copia backend/.env.example a backend/.env y ejecuta `npm run setup` para generar un secreto seguro.'
);

module.exports = {
    PORT: Number(process.env.PORT) || 5000,
    NODE_ENV: process.env.NODE_ENV || 'development',
    JWT_SECRET,
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '8h',
    DB_FILE: process.env.DB_FILE || path.join(__dirname, 'data', 'stockflow.sqlite'),
    CORS_ORIGIN: (process.env.CORS_ORIGIN || '')
        .split(',')
        .map((o) => o.trim())
        .filter(Boolean),
    ENABLE_WHATSAPP: process.env.ENABLE_WHATSAPP === 'true',
    ADMIN_PHONE: process.env.ADMIN_PHONE || null,
    SEED_ON_BOOT: process.env.SEED_ON_BOOT !== 'false',
};
