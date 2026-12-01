# StockFlow

[![CI](https://github.com/MarcelodaDev/stockflow/actions/workflows/ci.yml/badge.svg)](https://github.com/MarcelodaDev/stockflow/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Sistema de gestión de inventario, ventas y finanzas para pequeñas empresas. Construido para **Andes Supplements**, un emprendimiento real de suplementos deportivos en Riobamba, Ecuador.

Incluye control de acceso por roles, dashboard analítico, reportes exportables y gestión de compras a crédito con cálculo de ciclos de facturación.

## Demo

La demo pública todavía no está desplegada; `render.yaml` permite desplegarla en Render.

| Rol | Usuario | Contraseña | Permisos |
|---|---|---|---|
| Administrador | `admin` | `admin123` | Acceso total |
| Vendedor | `vendedor` | `vendedor123` | Ventas, clientes e inventario |
| Solo lectura | `demo` | `demo123` | Solo consulta |

En la pantalla de inicio de sesión hay un botón por cada rol que entra sin escribir credenciales.

> La base de datos de demostración se regenera automáticamente si está vacía, con ~90 días de ventas simuladas. La instancia gratuita se suspende tras 15 minutos de inactividad, así que la primera carga puede tardar unos segundos.

![Panel de control](docs/screenshots/dashboard.png)

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/ventas.png" alt="Punto de venta"><br><em>Punto de venta con búsqueda y paginación</em></td>
    <td width="50%"><img src="docs/screenshots/usuarios.png" alt="Gestión de usuarios"><br><em>Roles y permisos</em></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/inventario.png" alt="Inventario"><br><em>Inventario y márgenes</em></td>
    <td width="50%"><img src="docs/screenshots/reportes.png" alt="Reportes"><br><em>Reportes exportables a PDF y Excel</em></td>
  </tr>
</table>

## Stack

| Capa | Tecnologías |
|---|---|
| Panel admin | React 18, TypeScript, Vite, Tailwind CSS, React Router, Recharts, Framer Motion |
| API | Node.js, Express 5, SQLite (better-sqlite3), JWT, bcrypt, Helmet, express-rate-limit |
| Tienda pública | React 19, Vite, Tailwind CSS v4 (catálogo estático) |
| Infra | Docker multi-stage, Docker Compose |

## Arquitectura

```
stockflow/
├── admin/      Panel de gestión (SPA). Consume la API.
├── backend/    API REST + sirve el build del panel desde /public
└── frontend/   Tienda pública. Catálogo estático, sin backend.
```

En producción el panel se compila dentro de la imagen del backend y Express lo sirve como archivos estáticos. Un solo servicio, sin CORS y sin servidor web adicional.

## Control de acceso

La matriz de permisos vive en [`backend/server.js`](backend/server.js) y es auditable de un vistazo:

| Recurso | Lectura | Escritura |
|---|---|---|
| Productos, clientes, ventas | todos | admin, vendedor |
| Tarjetas y gastos | admin | admin |
| Dashboard | todos | — |
| Reportes | todos | admin (exportar) |
| Usuarios | admin | admin |

Dos middlewares lo implementan ([`backend/middleware/rbac.js`](backend/middleware/rbac.js)): `requireRole(...roles)` para permisos planos y `requireAccess(lectores, escritores)` para permisos asimétricos, que es lo que permite que un usuario de solo lectura navegue sin poder modificar nada.

**401 y 403 significan cosas distintas.** 401 es "tu sesión no vale, vuelve a entrar" y cierra la sesión en el cliente. 403 es "tu sesión está bien pero tu rol no alcanza" y solo muestra un aviso. Confundirlos expulsaría al usuario de demostración al primer botón que toque.

Guardas en la gestión de usuarios: no puedes eliminarte ni degradarte a ti mismo, y no se puede eliminar o degradar al último administrador — sin eso, un clic dejaría la aplicación inaccesible para siempre.

## API

| Método | Ruta | Descripción |
|---|---|---|
| `POST` | `/api/auth/login` | Inicio de sesión (límite: 10 intentos / 15 min) |
| `GET` | `/api/auth/me` | Usuario actual — también valida el token |
| `PUT` | `/api/auth/me/password` | Cambio de contraseña propia |
| `GET/POST/PUT/DELETE` | `/api/products` | Inventario |
| `POST` | `/api/products/:id/buy` | Reabastecer (descuenta cupo de tarjeta) |
| `GET` | `/api/products/:id/stock-history` | Historial de compras |
| `GET/POST/PUT/DELETE` | `/api/clients` | Clientes |
| `GET/POST/PUT/DELETE` | `/api/sales` | Ventas (paginado: `?page&limit&q&from&to`) |
| `GET/POST/PUT/DELETE` | `/api/cards` | Tarjetas de crédito |
| `POST` | `/api/cards/:id/pay` | Pagar tarjeta y restaurar cupo |
| `GET/POST/PUT/DELETE` | `/api/expenses` | Gastos |
| `GET` | `/api/dashboard/stats?range=30d` | Métricas agregadas en SQL |
| `GET` | `/api/reports/{sales,inventory,profit}` | Reportes (`?format=csv`) |
| `GET/POST/PUT/DELETE` | `/api/users` | Gestión de usuarios |
| `GET` | `/api/health` | Health check |

## Desarrollo local

Requiere Node.js 22 o superior.

**1. Backend**

```bash
cd backend
npm install
npm run setup
npm run dev
```

`npm run setup` crea el `.env` con un `JWT_SECRET` generado. La base SQLite se crea y se puebla con datos de demostración en el primer arranque.

**2. Panel admin**

```bash
cd admin
npm install
npm run dev
```

Disponible en `http://localhost:5174`.

### Con Docker

```bash
echo "JWT_SECRET=$(openssl rand -hex 48)" > .env
docker compose up --build
```

## Decisiones técnicas

**SQLite en vez de MySQL.** El proyecto usaba MySQL alojado, lo que ataba la demo a un servicio de pago y obligaba a configurar credenciales para poder ejecutarlo. Con SQLite cualquiera clona el repositorio y lo corre sin configurar nada. Se usa `better-sqlite3` porque es síncrono, lo que hace triviales las ocho transacciones multi-tabla del código — con un driver asíncrono sobre una sola conexión son difíciles de hacer correctas.

**PDF y Excel se generan en el cliente.** Hacerlo en el servidor implicaría Chrome headless o una librería pesada residente en memoria, sobre una instancia gratuita de 512 MB. Las librerías se cargan con `import()` dinámico dentro del manejador del clic, así que no entran en el bundle inicial: `jspdf` y `xlsx` suman ~845 KB que solo se descargan si el usuario exporta.

**WhatsApp es opcional y está apagado por defecto.** La integración usa Puppeteer, que arrancaba Chrome al importar el módulo — antes incluso de `app.listen()`. Cualquier servidor sin Chrome moría al arrancar. Ahora el módulo exporta stubs inocuos salvo que `ENABLE_WHATSAPP=true`.

**La tienda pública es estática.** No consume la API; su catálogo está compilado. Se documenta así a propósito en vez de presentarla como dinámica.

## Auditoría de seguridad

Este proyecto pasó por una revisión de seguridad. Lo corregido:

- **Secreto JWT con valor por defecto.** Había un fallback hardcodeado, publicado además en `.env.example`, con el que cualquiera podía firmar un token de administrador. Ahora la aplicación no arranca si `JWT_SECRET` no está definido — sin valor por defecto, deliberadamente.
- **Volcado completo de la base sin autenticar.** `GET /api/export-db` devolvía toda la base, incluidos los hashes de contraseñas, protegido solo por un token que se imprimía en la consola al arrancar. Se eliminó y se reemplazó por reportes de negocio filtrados por fecha y por rol.
- **CORS abierto a cualquier origen** → lista blanca por variable de entorno.
- **Sin límite de intentos de inicio de sesión** → 10 intentos por cada 15 minutos.
- **Enumeración de usuarios por tiempo de respuesta.** El endpoint respondía de inmediato si el usuario no existía y tardaba ~100 ms si existía. Ahora compara contra un hash señuelo para que el tiempo sea constante.
- **Errores crudos de base de datos expuestos al cliente** en más de 15 manejadores → manejador de errores central que traduce los códigos conocidos y oculta el resto.
- Se añadió `helmet` para las cabeceras de seguridad.

## Otras correcciones

- **Cálculo de ganancia incorrecto.** El VFI (costo variable por unidad) se descontaba en el dashboard y el inventario, pero se omitía en los formularios de venta y reabastecimiento. La ganancia mostrada al vender era mayor que la real. Unificado en un solo helper.
- **Consulta N+1** en el listado de ventas: hacía una consulta por venta dentro de un bucle. Ahora son dos consultas en total.
- **`JSON.parse` sin protección** sobre datos de la base: una sola fila mal formada tumbaba el endpoint completo con un error 500.
- Eliminadas ~750 líneas duplicadas entre los formularios de crear y editar venta, que eran ~90% idénticos.
- El `build` declaraba `strict: true` pero nunca ejecutaba `tsc`. Ahora sí, y pasa sin errores.

## Licencia

MIT — ver [LICENSE](LICENSE).

## Autor

Marcelo David Orozco Hernández — [@MarcelodaDev](https://github.com/MarcelodaDev)
