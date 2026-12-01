const ROLES = {
    ADMIN: 'admin',
    VENDEDOR: 'vendedor',
    LECTURA: 'lectura',
};

const ALL = Object.values(ROLES);
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function deny(res) {
    return res.status(403).json({
        error: 'No tienes permiso para realizar esta acción',
        code: 'FORBIDDEN_ROLE',
    });
}

// Flat guard: every method requires one of `allowed`.
function requireRole(...allowed) {
    return (req, res, next) => {
        if (!req.user) return res.status(401).json({ error: 'No autenticado', code: 'NO_TOKEN' });
        return allowed.includes(req.user.role) ? next() : deny(res);
    };
}

// Asymmetric guard: `readers` may GET, only `writers` may mutate.
function requireAccess(readers, writers) {
    return (req, res, next) => {
        if (!req.user) return res.status(401).json({ error: 'No autenticado', code: 'NO_TOKEN' });
        const allowed = SAFE_METHODS.has(req.method) ? readers : writers;
        return allowed.includes(req.user.role) ? next() : deny(res);
    };
}

module.exports = { ROLES, ALL, requireRole, requireAccess };
