
# 📋 Task Tracker — Sistema de Gestión de Proyectos y Tareas

Aplicación web desarrollada como proyecto final para la cátedra de **Programación Web**. Permite organizar y gestionar el flujo de trabajo bajo una estructura ágil jerárquica (**Proyectos → Épicas → Historias de Usuario → Tareas**), con autenticación de usuarios, métricas de progreso en tiempo real y persistencia en base de datos relacional.

---

## 🎓 Información Académica

- **Carrera:** Ingeniería en Sistemas (3.er Año)
- **Cátedra:** Programación Web
- **Profesor:** Walter Molina
- **Alumno:** Jeremías Mendoza

---

## ✨ Funcionalidades Principales

- **Autenticación y Registro de Usuarios (`/login`, `/register`):**
  - Creación de cuentas nuevas con validación de usuario y correo electrónico.
  - Inicio de sesión persistente mediante Context API (`AuthProvider`) y `localStorage`.
  - Protección de rutas privadas (`ProtectedRoute`) y redirección automática de rutas públicas (`AuthRoute`).
- **Panel de Control / Dashboard (`/home`):**
  - Indicadores clave (KPIs) en tiempo real: proyectos activos, historias en curso, tareas pendientes y tareas completadas.
  - Barra de progreso general de cumplimiento de tareas.
  - Accesos rápidos para crear **Proyectos**, **Historias** y **Tareas** directamente desde el inicio.
  - Tablero interactivo de tareas con filtros por estado (_Todas_, _Pendientes_, _Completadas_).
- **Gestión Jerárquica del Trabajo:**
  - **Mis Proyectos (`/my-projects`):** Listado y creación de proyectos con ícono, nombre y descripción.
  - **Detalle de Proyecto (`/my-projects/:projectId`):** Visualización de propietario, miembros y creación de **Épicas** asociadas al proyecto.
  - **Detalle de Épica (`/my-projects/:projectId/:epicId`):** Visualización de la épica y creación de **Historias de Usuario** con estado (_Por hacer_, _En progreso_, _Finalizada_) y puntos de esfuerzo.
  - **Mis Historias (`/my-stories`):** Vista global de historias con filtro entre todas las historias y las creadas por el usuario activo.
  - **Detalle de Historia y Tareas (`/my-projects/:projectId/:epicId/:storyId` y `/my-stories/:storyId`):** Cambio de estado de la historia en vivo y CRUD completo de **Tareas** (crear, editar, marcar como completada y eliminar).
- **Perfil y Configuración (`/settings`):**
  - Visualización de datos de la cuenta, edición de nombre/apellido y cierre de sesión.

---

## 🛠️ Tecnologías Utilizadas

- **Frontend:** React 18, Vite 5
- **Enrutamiento:** React Router DOM v6 (`createBrowserRouter`)
- **Gestión de Estado:** React Context API + Custom Hooks
- **Base de Datos y Backend-as-a-Service:** PostgreSQL (Supabase SDK `@supabase/supabase-js`)
- **Estilos e Iconografía:** CSS3 (Variables CSS, Flexbox, CSS Grid, Diseño Responsivo) y `react-icons`

---

## 📁 Estructura del Proyecto

```text
To-Do-List-v5/
├── public/
├── src/
│   ├── assets/          # Recursos gráficos e íconos SVG
│   ├── auth/            # AuthProvider y contexto de sesión de usuario
│   ├── components/      # Componentes reutilizables (Navbar, Cards, Login, Register, TaskList)
│   ├── context/         # Contextos adicionales de la aplicación
│   ├── hooks/           # Custom Hooks para consulta y actualización de datos
│   ├── pages/           # Vistas principales (Home, Dashboard, MyProjects, Epic, Story, Settings)
│   ├── routes/          # Configuración de rutas públicas y protegidas (Router.jsx)
│   ├── utils/           # Configuración del cliente de base de datos
│   ├── index.css        # Variables globales y sistema de diseño unificado
│   └── main.jsx         # Punto de entrada de la aplicación
├── .env                 # Variables de entorno (URL y clave pública de conexión)
├── package.json
└── vite.config.js
```

---

## 🚀 Instalación y Ejecución Local

1. **Clonar el repositorio e instalar dependencias:**

   ```bash
   npm install
   ```

2. **Configurar las variables de entorno:**
   Crear un archivo `.env` en la raíz del proyecto con las credenciales de conexión:

   ```env
   VITE_SUPABASE_URL=tu_project_url
   VITE_SUPABASE_PUBLISHABLE_KEY=tu_publishable_key
   ```

3. **Iniciar el servidor de desarrollo:**

   ```bash
   npm run dev
   ```

   La aplicación estará disponible en `http://localhost:5173`.

4. **Compilar para producción:**
   ```bash
   npm run build
   ```
