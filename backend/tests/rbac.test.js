const test = require('node:test');
const assert = require('node:assert');
const { ROLES, ALL, requireRole, requireAccess } = require('../middleware/rbac');

function invoke(middleware, { role, method = 'GET' }) {
    const req = { user: role ? { id: 1, role } : undefined, method };
    let status = null;
    let body = null;
    let nextCalled = false;

    const res = {
        status(code) {
            status = code;
            return this;
        },
        json(payload) {
            body = payload;
            return this;
        },
    };

    middleware(req, res, () => {
        nextCalled = true;
    });

    return { status, body, allowed: nextCalled };
}

test('requireRole permite solo los roles listados', () => {
    const guard = requireRole(ROLES.ADMIN);

    assert.strictEqual(invoke(guard, { role: 'admin' }).allowed, true);
    assert.strictEqual(invoke(guard, { role: 'vendedor' }).allowed, false);
    assert.strictEqual(invoke(guard, { role: 'lectura' }).allowed, false);
});

test('requireRole responde 403 con FORBIDDEN_ROLE, no 401', () => {
    // Critical: the client logs out on 401. A role denial must never do that.
    const result = invoke(requireRole(ROLES.ADMIN), { role: 'lectura' });

    assert.strictEqual(result.status, 403);
    assert.strictEqual(result.body.code, 'FORBIDDEN_ROLE');
});

test('requireRole responde 401 si no hay usuario autenticado', () => {
    const result = invoke(requireRole(ROLES.ADMIN), { role: null });

    assert.strictEqual(result.status, 401);
    assert.strictEqual(result.body.code, 'NO_TOKEN');
});

test('requireAccess deja leer a todos pero escribir solo a los autorizados', () => {
    const guard = requireAccess(ALL, [ROLES.ADMIN, ROLES.VENDEDOR]);

    for (const role of ALL) {
        assert.strictEqual(invoke(guard, { role, method: 'GET' }).allowed, true, `${role} debería poder leer`);
    }

    assert.strictEqual(invoke(guard, { role: 'admin', method: 'POST' }).allowed, true);
    assert.strictEqual(invoke(guard, { role: 'vendedor', method: 'POST' }).allowed, true);
    assert.strictEqual(invoke(guard, { role: 'lectura', method: 'POST' }).allowed, false);
});

test('requireAccess trata HEAD y OPTIONS como lectura', () => {
    const guard = requireAccess(ALL, [ROLES.ADMIN]);

    assert.strictEqual(invoke(guard, { role: 'lectura', method: 'HEAD' }).allowed, true);
    assert.strictEqual(invoke(guard, { role: 'lectura', method: 'OPTIONS' }).allowed, true);
});

test('requireAccess bloquea todos los métodos de escritura', () => {
    const guard = requireAccess(ALL, [ROLES.ADMIN]);

    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
        assert.strictEqual(
            invoke(guard, { role: 'vendedor', method }).allowed,
            false,
            `${method} debería estar bloqueado`
        );
    }
});

test('requireAccess con lista de escritores vacía es de solo lectura para todos', () => {
    const guard = requireAccess(ALL, []);

    assert.strictEqual(invoke(guard, { role: 'admin', method: 'GET' }).allowed, true);
    assert.strictEqual(invoke(guard, { role: 'admin', method: 'POST' }).allowed, false);
});
