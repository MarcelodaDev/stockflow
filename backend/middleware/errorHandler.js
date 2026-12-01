const { NODE_ENV } = require('../config');

class HttpError extends Error {
    constructor(status, message, code) {
        super(message);
        this.status = status;
        this.code = code;
    }
}

// Raw driver messages leak schema details, so only whitelisted HttpErrors reach the
// client with their own text. Everything else becomes a generic 500.
function errorHandler(err, req, res, next) {
    if (res.headersSent) return next(err);

    if (err instanceof HttpError) {
        return res.status(err.status).json({ error: err.message, code: err.code });
    }

    if (err && err.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
        return res.status(409).json({
            error: 'No se puede completar la operación porque el registro está en uso',
            code: 'FK_CONSTRAINT',
        });
    }

    if (err && err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        return res.status(409).json({ error: 'Ya existe un registro con ese valor', code: 'DUPLICATE' });
    }

    if (err && err.message === 'Origen no permitido por CORS') {
        return res.status(403).json({ error: err.message, code: 'CORS_DENIED' });
    }

    console.error(`[${req.method} ${req.originalUrl}]`, err);
    res.status(500).json({
        error: 'Error interno del servidor',
        code: 'INTERNAL',
        ...(NODE_ENV !== 'production' ? { detail: err.message } : {}),
    });
}

module.exports = errorHandler;
module.exports.HttpError = HttpError;
