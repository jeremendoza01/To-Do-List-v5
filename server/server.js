import 'dotenv/config';
import http from 'node:http';
import app from './app.js';
import { checkDatabaseConnection, closeDatabasePool } from './config/database.js';
import { initSocketServer, closeSocketServer } from './ws/socketServer.js';

const PORT = Number(process.env.PORT) || 3000;

const httpServer = http.createServer(app);
initSocketServer(httpServer);

async function startServer() {
    if (!process.env.JWT_SECRET) {
        console.warn(
            '[AUTH] Advertencia: JWT_SECRET no está definido en .env. Configuralo antes de emitir tokens.'
        );
    }

    try {
        const dbInfo = await checkDatabaseConnection();
        console.log(`[DB] Conexión a PostgreSQL verificada (${dbInfo.server_time}).`);
    } catch (err) {
        console.warn(`[DB] Advertencia al verificar PostgreSQL: ${err.message}`);
    }

    httpServer.listen(PORT, () => {
        console.log(`[SERVER] API REST escuchando en http://localhost:${PORT}/api/v1`);
        console.log(`[WS] WebSocket nativo activo en ws://localhost:${PORT}`);
    });
}

function shutdown(signal) {
    console.log(`\n[SERVER] Señal ${signal} recibida. Cerrando servidor ordenadamente...`);
    closeSocketServer();
    httpServer.close(async () => {
        try {
            await closeDatabasePool();
            console.log('[DB] Pool de conexiones PostgreSQL cerrado.');
        } catch (err) {
            console.error('[DB] Error cerrando pool:', err.message);
        } finally {
            process.exit(0);
        }
    });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
