import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import apiV1Routes from './routes/index.js';
import { errorHandler } from './middlewares/errorHandler.js';

const app = express();

// Confiar en reverse proxy (Render, Railway, Fly, Nginx) para IP real y cookies Secure
if (process.env.NODE_ENV === 'production' || process.env.TRUST_PROXY === 'true') {
    app.set('trust proxy', 1);
}

// 1. Cabeceras de seguridad HTTP
app.use(helmet());

// 2. Logs HTTP
app.use(morgan(process.env.NODE_ENV === 'production' ? 'common' : 'dev'));

// 3. CORS con lista explícita de orígenes permitidos
const envOrigins = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

const allowedOrigins = new Set([
    ...envOrigins,
    ...(process.env.NODE_ENV !== 'production'
        ? ['http://localhost:5173', 'http://127.0.0.1:5173']
        : []),
]);

app.use(
    cors({
        origin(origin, callback) {
            // Permitir requests sin origin (Postman, curl, health checks, apps servidor-a-servidor)
            if (!origin) return callback(null, true);
            const normalizedOrigin = origin.replace(/\/+$/, '');
            if (allowedOrigins.has(normalizedOrigin)) {
                return callback(null, true);
            }
            return callback(new Error('CORS_ORIGIN_NOT_ALLOWED'));
        },
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
        allowedHeaders: ['Content-Type', 'Authorization'],
        exposedHeaders: ['Location'],
        credentials: true,
    })
);

// 4. Parseo de JSON y cookies
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

// 5. Rate Limiting (general en /api y estricto en login/register)
const appLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        error: {
            code: 'RATE_LIMIT_EXCEEDED',
            message: 'Demasiadas peticiones desde esta IP. Intenta nuevamente en unos minutos.',
        },
    },
});

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        error: {
            code: 'AUTH_RATE_LIMIT_EXCEEDED',
            message: 'Demasiados intentos de autenticación. Espera 15 minutos antes de reintentar.',
        },
    },
});

app.use('/api', appLimiter);
app.use('/api/v1/auth/login', authLimiter);
app.use('/api/v1/auth/register', authLimiter);

// 6. Montaje de rutas API REST v1 (incluye GET /api/v1/health)
app.use('/api/v1', apiV1Routes);

// 7. Ruta no encontrada (404) y manejador global de errores
app.use((req, res) => {
    res.status(404).json({
        error: {
            code: 'NOT_FOUND',
            message: `Ruta no encontrada: ${req.method} ${req.originalUrl}`,
        },
    });
});

app.use(errorHandler);

export default app;
