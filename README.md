<div align="center">

# 📋 Task Tracker

**Sistema Full-Stack de Gestión Ágil de Proyectos, Épicas, Historias y Tareas**  
*Arquitectura distribuida de 3 capas · API REST · JWT con Refresh Token Rotation · WebSockets en tiempo real*

[![Live Demo](https://img.shields.io/badge/Demo_en_vivo-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://to-do-list-v5.vercel.app/)
![React](https://img.shields.io/badge/React-18.3-17a2b8?style=for-the-badge&logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6.4-646cff?style=for-the-badge&logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Express-4.21-339933?style=for-the-badge&logo=node.js&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-pg_8.13-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![WebSockets](https://img.shields.io/badge/WebSockets-ws_8.18-0f172a?style=for-the-badge&logo=socketdotio&logoColor=white)

</div>

---

## 🎓 Cátedra

> **Universidad Nacional de Villa Mercedes (UNViMe)** — Ingeniería en Sistemas (3.er Año)  
> **Materia:** Programación Web 2026 · **Profesor:** Walter Molina · **Alumno:** Jeremías Mendoza

---

## ✨ Qué ofrece

- **Flujo ágil jerárquico:** CRUD completo para **Proyectos → Épicas → Historias de Usuario → Tareas** con proyecto de ejemplo precargable.
- **Dashboard con KPIs en vivo:** métricas de avance, barra de cumplimiento y tablero interactivo de tareas con filtros.
- **Estados diferenciados por color:** identificación visual inmediata para **Por hacer / Pendiente** (ámbar), **En progreso** (celeste) y **Finalizada / Completada** (verde).
- **Tiempo real nativo (`ws`):** indicador **`● En vivo`** en la barra; cambios en una pestaña se reflejan al instante en las demás sin recargar.
- **Seguridad moderna:** contraseñas hasheadas con `bcrypt`, **Access Token JWT solo en memoria** y **Refresh Token Rotation** en cookie `HttpOnly` con detección de reúso (*Token Reuse Detection*).
- **Modo Claro y Modo Noche:** tema persistente sin parpadeo al recargar y diseño 100% responsivo.

---

## 🏗️ Arquitectura de 3 Capas

```text
 [ Capa 1: Frontend (Vercel) ]        React 18 + Vite 6 + WebSocket nativo
               │                      HTTPS REST (/api/v1) + WSS
 [ Capa 2: Backend (Railway) ]        Express 4 + ws + MVC/Services + JWT RTR
               │                      pg Pool + SQL parametrizado ($1, $2...)
 [ Capa 3: Base de Datos (Supabase) ] PostgreSQL (users, refresh_tokens, projects, epics, stories, tasks)
```

| Capa del Backend | Carpeta | Rol |
| --- | --- | --- |
| **Routes** | `server/routes/` | Mapa HTTP modular (`/api/v1/*`), sin lógica ni SQL. |
| **Middlewares** | `server/middlewares/` | `verifyToken` (JWT) y `errorHandler` centralizado (+ `helmet`, `cors`, `morgan`, `rate-limit`). |
| **Controllers** | `server/controllers/` | Validación HTTP, cookies `HttpOnly`, cabecera `Location` y respuestas `{ data, meta }`. |
| **Services** | `server/services/` | Reglas de negocio, permisos `owner`/`member`, RTR y emisión de eventos WS. |
| **Models** | `server/models/` | Única capa con consultas SQL parametrizadas mediante `pg`. |
| **Realtime** | `server/ws/socketServer.js` | Servidor `ws` autenticado con JWT, heartbeat `ping/pong` y entrega filtrada por proyecto. |

---

## 🛠️ Stack y Versiones

- **Frontend:** `react` `^18.3.1` · `react-router-dom` `^7.18.7` · `react-icons` `^5.3.0` · `vite` `^6.4.6` · CSS3
- **Backend:** `express` `^4.21.2` · `pg` `^8.13.3` · `ws` `^8.18.0` · `jsonwebtoken` `^9.0.2` · `bcrypt` `^6.0.0` · `helmet` `^8.0.0` · `cors` `^2.8.5` · `cookie-parser` `^1.4.7` · `express-rate-limit` `^7.5.0` · `morgan` `^1.10.0` · `dotenv` `^16.4.7`

---

## 🚀 Puesta en marcha local

### 1. Base de datos PostgreSQL
Ejecutá [`server/sql/init.sql`](server/sql/init.sql) en tu base PostgreSQL (o SQL Editor de Supabase). El script es idempotente y activa el endurecimiento de seguridad en `public`.

### 2. Backend (`server/`)
```bash
cd server
npm install
cp .env.example .env   # completar DATABASE_URL y JWT_SECRET
npm run dev            # http://localhost:3000/api/v1  |  ws://localhost:3000
```

### 3. Frontend (raíz del proyecto)
```bash
npm install
cp .env.example .env   # listo para localhost por defecto
npm run dev            # http://localhost:5173
```

---

## 📡 API REST (`/api/v1`) y Eventos WebSocket

<details>
<summary><b>Ver tabla completa de endpoints REST (/api/v1)</b></summary>

Todas las respuestas devuelven `{ data }` (y `meta` en listados `?page=1&limit=20`). Los `POST` devuelven `201 Created` con cabecera `Location`.

| Método | Endpoint | Auth | Descripción |
| --- | --- | --- | --- |
| `GET` | `/api/v1/health` | Pública | Estado del servidor |
| `POST` | `/api/v1/auth/register` | Pública | Registro (`bcrypt` + JWT + cookie `HttpOnly`) |
| `POST` | `/api/v1/auth/login` | Pública | Inicio de sesión (`username` o `email`) |
| `POST` | `/api/v1/auth/refresh` | Cookie | Rotación de refresh token + detección de reúso |
| `POST` | `/api/v1/auth/logout` | Cookie | Revoca token y limpia cookie |
| `GET` | `/api/v1/auth/me` | JWT | Perfil del usuario autenticado |
| `GET` / `PATCH` | `/api/v1/users` · `/api/v1/users/me` | JWT | Usuarios compartidos por proyecto / editar perfil |
| `GET` | `/api/v1/dashboard` | JWT | Scope completo (`projects`, `epics`, `stories`, `tasks`, `kpis`) |
| `GET` / `POST` | `/api/v1/projects` · `/projects/sample` | JWT | Listar, crear proyecto (+ Épica Principal) o cargar ejemplo |
| `GET` / `PUT` / `DELETE` | `/api/v1/projects/:projectId` | JWT | Detalle (owner/member), editar o eliminar (solo owner) |
| `GET` / `POST` | `/api/v1/projects/:projectId/epics` | JWT | Listar o crear épicas de un proyecto |
| `GET` / `PUT` / `DELETE` | `/api/v1/epics` · `/epics/:epicId` | JWT | Listar épicas accesibles, detalle, editar o eliminar |
| `GET` / `POST` | `/api/v1/epics/:epicId/stories` | JWT | Listar o crear historias de una épica |
| `GET` / `PATCH` / `DELETE` | `/api/v1/stories` · `/stories/:storyId` | JWT | Listar historias, detalle, actualizar estado/datos o eliminar |
| `GET` / `POST` | `/api/v1/stories/:storyId/tasks` | JWT | Listar o crear tareas de una historia |
| `PATCH` / `DELETE` | `/api/v1/tasks/:taskId` | JWT | Editar, marcar como completada o eliminar tarea |

</details>

<details>
<summary><b>Ver eventos WebSocket y pruebas rápidas (REST Client / curl)</b></summary>

**Eventos WebSocket (`ws`):** autenticación por `?token=<jwt>` o `{ "type": "AUTH", "token": "<jwt>" }` (cierre `1008` si es inválido).
- `PROJECT_CREATED` · `PROJECT_UPDATED` · `PROJECT_DELETED`
- `EPIC_CREATED` · `EPIC_UPDATED` · `EPIC_DELETED`
- `STORY_CREATED` · `STORY_UPDATED` · `STORY_DELETED`
- `TASK_CREATED` · `TASK_UPDATED` · `TASK_DELETED`

**Pruebas HTTP:** abrí [`server/requests.http`](server/requests.http) en VS Code (*REST Client*) o ejecutá:

```bash
curl -s http://localhost:3000/api/v1/health
curl -i -c cookies.txt -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"tu_usuario","password":"tu_password"}'
curl -s -b cookies.txt -c cookies.txt -X POST http://localhost:3000/api/v1/auth/refresh
```

</details>

---

<div align="center">

<sub>Scripts: <code>npm run dev</code> · <code>npm run build</code> · <code>npm run lint</code> (raíz) &nbsp;|&nbsp; <code>npm run dev</code> · <code>npm start</code> (en <code>server/</code>)</sub>

</div>
