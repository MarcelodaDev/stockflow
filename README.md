# Andes Supplements

Monorepo del sistema completo de **Andes Supplements** — tienda de suplementos deportivos en Ecuador.

## Estructura

```
andes-supplements/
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
npm run dev            # Usa node --watch (Node 18+)
```

Corre en `http://localhost:5000`. El esquema de base de datos se crea automáticamente.
Usuario admin por defecto: `admin` / `admin123`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Corre en `http://localhost:5173`. Las peticiones a `/api/*` se redirigen al backend en desarrollo.

## Docker (producción)

```bash
cp backend/.env.example backend/.env  # Editar con credenciales de producción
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

## Rutas del backend (API)

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/api/auth/login` | Login (retorna JWT) |
| GET | `/api/products` | Listar productos |
| POST | `/api/products` | Crear producto |
| PUT | `/api/products/:id` | Editar producto |
| DELETE | `/api/products/:id` | Eliminar producto |
| POST | `/api/products/:id/buy` | Reabastecer stock |
| GET | `/api/sales` | Listar ventas |
| POST | `/api/sales` | Registrar venta |
| GET | `/api/clients` | Listar clientes |
| GET | `/api/cards` | Tarjetas de crédito |
| GET | `/api/expenses` | Gastos |

> Todas las rutas excepto `/api/auth/*` requieren `Authorization: Bearer <token>`.

## Autor

Marcelo Orozco — [@MarcelodaDev](https://github.com/MarcelodaDev)  
Estudiante de Ingeniería en Software — ESPOCH, Ecuador
