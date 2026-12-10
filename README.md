# 📋 Task Tracker — Sistema de Gestión de Proyectos y Tareas (Arquitectura 3 Capas)

Aplicación web full-stack desarrollada para la cátedra **Programación Web 2026 (UNViMe)**. Permite organizar y gestionar el flujo de trabajo bajo una estructura ágil jerárquica (**Proyectos → Épicas → Historias de Usuario → Tareas**) con arquitectura distribuida de **3 capas**, autenticación segura mediante **JWT + Refresh Token Rotation (RTR)** y sincronización en tiempo real mediante **WebSockets nativos (`ws`)**.

---

## 🎓 Información Académica

- **Universidad:** Universidad Nacional de Villa Mercedes (UNViMe)
- **Carrera:** Ingeniería en Sistemas (3.er Año)
- **Cátedra:** Programación Web 2026
- **Profesor:** Walter Molina
- **Alumno:** Jeremías Mendoza

---

## 🏗️ Arquitectura de 3 Capas (3-Tier)

```text
┌──────────────────────────────────────────────────────────┐
│  CAPA 1 — FRONTEND (SPA React 18 + Vite 6)               │
│  - Cliente HTTP centralizado (src/services/apiClient.js) │
│  - Access Token solo en memoria + cookie HttpOnly        │
│  - WebSocket nativo (src/services/wsClient.js)           │
└─────────────────────────┬────────────────────────────────┘
                          │ HTTPS / REST (/api/v1) + WS/WSS
┌─────────────────────────▼────────────────────────────────┐
│  CAPA 2 — BACKEND (Node.js + Express 4 + ws)             │
│  - Middlewares: helmet, morgan, cors, cookie-parser,     │
│    express-rate-limit, verifyToken, errorHandler         │
│  - MVC + Services: Routes → Controllers → Services       │
│                    → Models                              │
│  - Servidor WebSocket nativo acoplado al http.Server     │
└─────────────────────────┬────────────────────────────────┘
                          │ pg (node-postgres) Pool + SQL parametrizado
┌─────────────────────────▼────────────────────────────────┐
│  CAPA 3 — BASE DE DATOS (PostgreSQL / Supabase)          │
│  - Tablas: users, refresh_tokens, projects, epics,       │
│            stories, tasks                                │
│  - Acceso exclusivo desde el backend                     │
└──────────────────────────────────────────────────────────┘
```

### Separación estricta de capas en el Backend (`server/`)

| Capa | Ubicación | Responsabilidad |
| --- | --- | --- |
| **Routes** | `server/routes/` | Únicamente mapa HTTP con `express.Router()` (sin SQL ni lógica de negocio). |
| **Middlewares** | `server/middlewares/` | Validación de JWT (`verifyToken.js`) y manejo centralizado de errores (`errorHandler.js`). |
| **Controllers** | `server/controllers/` | Lectura de `req.params`, `req.query`, `req.body`, `req.cookies`, `req.user`, gestión de cookies/cabeceras `Location` y respuestas JSON con códigos HTTP semánticos. |
| **Services** | `server/services/` | Lógica de negocio, hashing con `bcrypt`, emisión/rotación de tokens, control de autorización (`owner`/`members` → `403`), paginación y emisión de eventos WebSocket. |
| **Models** | `server/models/` | **Única capa que escribe SQL** con consultas parametrizadas (`$1, $2...`) usando `pg`. Nunca recibe `req` ni `res`. |
| **WebSocket** | `server/ws/socketServer.js` | Autenticación JWT de sockets, heartbeat (`ping`/`pong`) y `notifyUsers(userIds, event)`. |

---

## 🔐 Flujo de Autenticación (Dual-Token + Refresh Token Rotation)

1. **Access Token (JWT):**
   - Firmado con `HS256` (`JWT_SECRET`) y vida corta (`15m` por defecto).
   - Payload mínimo: `{ sub, username, role }`.
   - Se envía en el body JSON y el frontend lo guarda **exclusivamente en memoria** (nunca en `localStorage`).
2. **Refresh Token + Rotación (RTR):**
   - Token opaco aleatorio (512 bits) con vida de **7 días**, enviado únicamente mediante cookie `HttpOnly` (`path: '/api/v1/auth'`, `secure` en producción, `sameSite: 'none'` en producción / `'lax'` en desarrollo).
   - En PostgreSQL (`refresh_tokens`) se persiste **solo su hash SHA-256**, junto a `family_id`, `ip_address` y `user_agent`.
3. **Detección de Reúso (Token Reuse Detection):**
   - Cada llamada a `POST /api/v1/auth/refresh` marca el token actual como `is_used = true` y emite uno nuevo dentro de la misma `family_id`.
   - Si se intenta reutilizar un token ya usado o revocado, el servidor revoca automáticamente **toda la familia de tokens** (`is_revoked = true`), limpia la cookie y responde `401 Unauthorized`.
4. **Reintento silencioso en el frontend:**
   - Ante un `401`, `apiClient.js` dispara una única llamada compartida a `POST /api/v1/auth/refresh` (evitando múltiples rotaciones concurrentes), actualiza el token en memoria y reintenta la petición original.

---

## ⚡ Eventos WebSocket en Tiempo Real (`ws`)

El servidor WebSocket corre sobre el mismo `http.Server` de Express (`ws://localhost:3000` en local, `wss://...` en producción).

- **Autenticación del socket:** mediante query string `?token=<jwt>` o mensaje inicial `{ "type": "AUTH", "token": "<jwt>" }`. Ante token ausente/inválido se cierra la conexión con código `1008`.
- **Heartbeat:** ping/pong automático cada 30 segundos para liberar conexiones caídas.
- **Entrega segura (`notifyUsers`):** cada evento solo se envía a clientes autenticados cuyo `userId` sea propietario o miembro del proyecto afectado.
- **Eventos emitidos:**
  - `PROJECT_CREATED`, `PROJECT_UPDATED`, `PROJECT_DELETED`
  - `EPIC_CREATED`, `EPIC_UPDATED`, `EPIC_DELETED`
  - `STORY_CREATED`, `STORY_UPDATED`, `STORY_DELETED`
  - `TASK_CREATED`, `TASK_UPDATED`, `TASK_DELETED`

El frontend muestra un indicador de estado en tiempo real en la barra de navegación (**En vivo** / **Reconectando**) y actualiza instantáneamente KPIs, barra de progreso y listados entre múltiples pestañas abiertas sin recargar.

---

## 📡 Endpoints de la API REST (`/api/v1`)

Todas las respuestas exitosas devuelven `{ data: ... }`. Los listados paginados (`?page=1&limit=20`) devuelven `{ data: [...], meta: { page, limit, total, totalPages } }`. Todos los `POST` de creación devuelven `201 Created` con cabecera HTTP `Location`.

| Método | Ruta | Auth | Permisos / Notas | Códigos |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/health` | Pública | Estado del servicio | `200` |
| `POST` | `/api/v1/auth/register` | Pública | Rate limit estricto (20/15m). Setea cookie `refreshToken` y cabecera `Location`. | `201`, `400`, `409` |
| `POST` | `/api/v1/auth/login` | Pública | Rate limit estricto (20/15m). Acepta `username` o `email`. | `200`, `400`, `401` |
| `POST` | `/api/v1/auth/refresh` | Cookie | Rotación de refresh token + detección de reúso | `200`, `401` |
| `POST` | `/api/v1/auth/logout` | Cookie | Revoca refresh token actual y limpia cookie | `200` |
| `GET` | `/api/v1/auth/me` | JWT | Perfil del usuario autenticado | `200`, `401`, `404` |
| `GET` | `/api/v1/users?ids=id1,id2` | JWT | Solo usuarios que comparten proyecto con el solicitante | `200`, `401` |
| `PATCH` | `/api/v1/users/me` | JWT | Actualiza `first_name` y `last_name` propios | `200`, `400`, `401` |
| `GET` | `/api/v1/dashboard` | JWT | Devuelve `projects`, `epics`, `stories`, `tasks` y `kpis` | `200`, `401` |
| `GET` | `/api/v1/projects` | JWT | Proyectos accesibles (paginado) | `200`, `401` |
| `GET` | `/api/v1/projects/:projectId` | JWT | Owner o member | `200`, `403`, `404` |
| `POST` | `/api/v1/projects` | JWT | Crea proyecto + "Épica Principal" en transacción | `201`, `400` |
| `POST` | `/api/v1/projects/sample` | JWT | Crea proyecto de ejemplo completo (épicas, historias, tareas) | `201` |
| `PUT` | `/api/v1/projects/:projectId` | JWT | Solo owner | `200`, `400`, `403`, `404` |
| `DELETE` | `/api/v1/projects/:projectId` | JWT | Solo owner (borrado en cascada) | `204`, `403`, `404` |
| `GET` | `/api/v1/projects/:projectId/epics` | JWT | Owner o member (paginado) | `200`, `403`, `404` |
| `POST` | `/api/v1/projects/:projectId/epics` | JWT | Owner o member | `201`, `400`, `403`, `404` |
| `GET` | `/api/v1/epics` | JWT | Todas las épicas accesibles (paginado) | `200`, `401` |
| `GET` | `/api/v1/epics/:epicId` | JWT | Owner o member del proyecto padre | `200`, `403`, `404` |
| `PUT` | `/api/v1/epics/:epicId` | JWT | Owner o member del proyecto padre | `200`, `400`, `403`, `404` |
| `DELETE` | `/api/v1/epics/:epicId` | JWT | Owner o member del proyecto padre | `204`, `403`, `404` |
| `GET` | `/api/v1/stories` | JWT | Historias accesibles (paginado, soporta `?mine=true`) | `200`, `401` |
| `GET` | `/api/v1/epics/:epicId/stories` | JWT | Owner o member del proyecto padre (paginado) | `200`, `403`, `404` |
| `GET` | `/api/v1/stories/:storyId` | JWT | Owner o member del proyecto padre | `200`, `403`, `404` |
| `POST` | `/api/v1/epics/:epicId/stories` | JWT | Owner o member del proyecto padre | `201`, `400`, `403`, `404` |
| `PATCH` | `/api/v1/stories/:storyId` | JWT | Actualiza estado, título, descripción, puntos y fechas | `200`, `400`, `403`, `404` |
| `DELETE` | `/api/v1/stories/:storyId` | JWT | Owner o member del proyecto padre | `204`, `403`, `404` |
| `GET` | `/api/v1/stories/:storyId/tasks` | JWT | Owner o member del proyecto padre (paginado) | `200`, `403`, `404` |
| `POST` | `/api/v1/stories/:storyId/tasks` | JWT | Owner o member del proyecto padre | `201`, `400`, `403`, `404` |
| `PATCH` | `/api/v1/tasks/:taskId` | JWT | Actualiza nombre, descripción y `done` | `200`, `400`, `403`, `404` |
| `DELETE` | `/api/v1/tasks/:taskId` | JWT | Owner o member del proyecto padre | `204`, `403`, `404` |

---

## 🛠️ Tecnologías y Versiones Reales

### Frontend (raíz `package.json`)
- **React:** `^18.3.1` (`react`, `react-dom`)
- **Vite:** `^6.4.6` (`@vitejs/plugin-react-swc` `^3.5.0`)
- **React Router DOM:** `^7.18.7`
- **Iconografía:** `react-icons` `^5.3.0`
- **Linting:** `eslint` `^9.9.0`
- **Estilos:** CSS3 con variables globales, Flexbox, Grid y soporte claro/oscuro (`ThemeProvider`)

### Backend (`server/package.json`)
- **Express:** `^4.21.2`
- **PostgreSQL Driver:** `pg` `^8.13.3`
- **WebSockets nativos:** `ws` `^8.18.0`
- **Autenticación y Seguridad:** `jsonwebtoken` `^9.0.2`, `bcrypt` `^6.0.0`, `helmet` `^8.0.0`, `cors` `^2.8.5`, `cookie-parser` `^1.4.7`, `express-rate-limit` `^7.5.0`
- **Logs y Configuración:** `morgan` `^1.10.0`, `dotenv` `^16.4.7`

---

## 📁 Estructura del Proyecto

```text
To-Do-List-v5/
├── src/
│   ├── auth/                # AuthProvider (token en memoria) y authConfig
│   ├── components/          # Navbar, Cards, Login, Register, TaskList, ThemeToggle
│   ├── hooks/               # Custom Hooks conectados a /api/v1
│   ├── pages/               # Dashboard, MyProjects, ProjectDetails, Epic, MyStories, Story, Settings
│   ├── realtime/            # RealtimeProvider y hook useRealtimeEvent
│   ├── routes/              # Enrutamiento público y protegido (Router.jsx)
│   ├── services/            # apiClient.js (HTTP + RTR) y wsClient.js (WebSocket nativo)
│   ├── theme/               # Modo claro / oscuro
│   ├── index.css            # Sistema de diseño global
│   └── main.jsx
├── server/
│   ├── config/              # database.js (Pool pg y utilidades de transacción)
│   ├── controllers/         # Controladores HTTP (auth, user, project, epic, story, task, dashboard)
│   ├── middlewares/         # verifyToken.js y errorHandler.js
│   ├── models/              # Única capa con SQL parametrizado
│   ├── routes/              # Enrutadores modulares montados en /api/v1
│   ├── services/            # Lógica de negocio, autorización y emisión WS
│   ├── sql/                 # init.sql (esquema PostgreSQL idempotente)
│   ├── utils/               # AppError, paginación y validadores
│   ├── ws/                  # socketServer.js (WebSocketServer con ws)
│   ├── app.js               # Pipeline de middlewares Express y montaje de rutas
│   ├── server.js            # Arranque HTTP + WebSocket + verificación DB
│   ├── requests.http        # Colección de pruebas HTTP (REST Client)
│   ├── .env.example
│   └── package.json
├── .env.example
├── package.json
└── vite.config.js
```

---

## 🚀 Instalación y Ejecución Local

### 1. Inicializar la Base de Datos PostgreSQL (Supabase o local)

Ejecutá el script idempotente [`server/sql/init.sql`](server/sql/init.sql) en el **SQL Editor de Supabase** o mediante `psql`:

```bash
psql "$DATABASE_URL" -f server/sql/init.sql
```

### 2. Configurar y levantar el Backend (`server/`)

```bash
cd server
npm install
cp .env.example .env
```

Editá `server/.env` con tu `DATABASE_URL` de PostgreSQL/Supabase y un `JWT_SECRET` seguro (mínimo 32 caracteres aleatorios):

```env
PORT=3000
NODE_ENV=development
DATABASE_URL=postgresql://postgres:tu_password@localhost:5432/task_tracker
JWT_SECRET=generar_un_secreto_largo_y_aleatorio
JWT_ACCESS_EXPIRES=15m
ALLOWED_ORIGINS=http://localhost:5173
```

Iniciá el backend en modo desarrollo:

```bash
npm run dev
```

El servidor quedará disponible en:
- API REST: `http://localhost:3000/api/v1`
- WebSocket: `ws://localhost:3000`

### 3. Configurar y levantar el Frontend (raíz del proyecto)

En otra terminal, desde la raíz del proyecto:

```bash
npm install
cp .env.example .env
npm run dev
```

La aplicación React quedará disponible en `http://localhost:5173`.

---

## 🧪 Cómo probar la API REST (REST Client o `curl`)

Podés ejecutar todas las peticiones desde [`server/requests.http`](server/requests.http) (extensión *REST Client* en VS Code) o con `curl` guardando la cookie `HttpOnly` en `cookies.txt`:

```bash
# 1. Health check
curl -s http://localhost:3000/api/v1/health

# 2. Registro (guarda cookie HttpOnly refreshToken en cookies.txt y muestra cabecera Location)
curl -i -c cookies.txt -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"firstName":"Juan","lastName":"Perez","username":"juanperez","password":"password123"}'

# 3. Login
curl -s -c cookies.txt -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"juanperez","password":"password123"}'

# 4. Refresh Token Rotation (rota la cookie en cookies.txt y devuelve nuevo Access Token)
curl -s -b cookies.txt -c cookies.txt -X POST http://localhost:3000/api/v1/auth/refresh

# 5. Crear proyecto (reemplazar <ACCESS_TOKEN>)
curl -i -X POST http://localhost:3000/api/v1/projects \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"name":"Proyecto Demo","description":"Prueba REST + WS","icon":"🚀"}'

# 6. Consultar Dashboard
curl -s http://localhost:3000/api/v1/dashboard \
  -H "Authorization: Bearer <ACCESS_TOKEN>"

# 7. Logout (revoca refresh token y limpia cookie)
curl -s -b cookies.txt -c cookies.txt -X POST http://localhost:3000/api/v1/auth/logout
```

---

## 📦 Scripts disponibles

- **Frontend (raíz):** `npm run dev` · `npm run build` · `npm run lint` · `npm run preview`
- **Backend (`server/`):** `npm run dev` · `npm start` · `npm run check`
