// Creates backend/.env from .env.example with a freshly generated JWT_SECRET.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = path.join(__dirname, '..');
const envPath = path.join(root, '.env');
const examplePath = path.join(root, '.env.example');

if (fs.existsSync(envPath)) {
    console.log('backend/.env ya existe. No se sobrescribe.');
    process.exit(0);
}

const secret = crypto.randomBytes(48).toString('hex');
const content = fs.readFileSync(examplePath, 'utf8').replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${secret}`);

fs.writeFileSync(envPath, content);
console.log('backend/.env creado con un JWT_SECRET nuevo.');
