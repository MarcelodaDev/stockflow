# StockFlow

Monorepo del sistema completo de **StockFlow** — plataforma de suplementos deportivos con tienda pública y gestión de inventario.

## Estructura

```
stockflow/
├── frontend/   # Tienda pública (React 19 + Vite + TypeScript + Tailwind v4 + Zustand + React Router)
├── backend/    # API REST (Node.js + Express + MySQL + JWT + WhatsApp)
└── docker-compose.yml
```

## Desarrollo local

### Backend

```bash
cd backend
cp .env.example .env   # Editar con tus credenciales MySQL
npm install
npm run dev            # node --watch (Node 18+)
```

Corre en `http://localhost:5000`. El esquema de base de datos se crea automáticamente al iniciar.  
Credenciales admin por defecto: `admin` / `admin123`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Corre en `http://localhost:5173`. Las peticiones a `/api/*` se redirigen automáticamente al backend.

## Docker (producción)

```bash
cp backend/.env.example backend/.env  # Completar con credenciales de producción
docker-compose up --build -d
```

| Servicio | URL |
|----------|-----|
| Tienda pública | http://localhost:3000 |
| API backend | http://localhost:5000 |

## Stack

| Capa | Tecnologías |
|------|-------------|
| Frontend | React 19, Vite 8, TypeScript, Tailwind CSS v4, Zustand, React Router 7, Lucide React |
| Backend | Node.js, Express 5, MySQL (mysql2), JWT, bcryptjs, whatsapp-web.js |
| Infra | Docker, Docker Compose, Nginx |

## Rutas del frontend

| Ruta | Vista |
|------|-------|
| `/` | Catálogo de productos |
| `/producto/:id` | Detalle de producto |
| `/combos` | Combos disponibles |
| `/crear-combo` | Arma tu combo personalizado |

## API (backend)

> Todas las rutas excepto `/api/auth/*` requieren `Authorization: Bearer <token>`.

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/api/auth/login` | Login — retorna JWT |
| GET/POST | `/api/products` | Listar / crear productos |
| PUT/DELETE | `/api/products/:id` | Editar / eliminar producto |
| POST | `/api/products/:id/buy` | Reabastecer stock |
| GET/POST | `/api/sales` | Ventas |
| GET/POST | `/api/clients` | Clientes |
| GET/POST | `/api/cards` | Tarjetas de crédito |
| GET/POST | `/api/expenses` | Gastos |

## Autor

Marcelo Orozco — [@MarcelodaDev](https://github.com/MarcelodaDev)  
Estudiante de Ingeniería en Software — ESPOCH, Ecuador
