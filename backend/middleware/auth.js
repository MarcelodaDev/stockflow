const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config');

// 401 means "your session is invalid, log in again" — the client logs out on this.
// 403 is reserved exclusively for role denial (see middleware/rbac.js), which must
// NOT log the user out.
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Format: Bearer TOKEN

    if (!token) {
        return res.status(401).json({ error: 'No autenticado', code: 'NO_TOKEN' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            const expired = err.name === 'TokenExpiredError';
            return res.status(401).json({
                error: expired ? 'Sesión expirada' : 'Token inválido',
                code: expired ? 'TOKEN_EXPIRED' : 'TOKEN_INVALID',
            });
        }
        req.user = user;
        next();
    });
}

module.exports = authenticateToken;
