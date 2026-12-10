import { WebSocket, WebSocketServer } from 'ws';
import jwt from 'jsonwebtoken';

let wss = null;
let heartbeatInterval = null;

const HEARTBEAT_MS = 30000;
const AUTH_TIMEOUT_MS = 5000;

function verifyAccessToken(token) {
    if (!token || typeof token !== 'string') return null;
    const secret = process.env.JWT_SECRET;
    if (!secret) return null;

    try {
        const decoded = jwt.verify(token, secret);
        if (!decoded?.sub) return null;
        return decoded;
    } catch {
        return null;
    }
}

function extractTokenFromRequest(req) {
    try {
        const url = new URL(req.url || '/', 'http://localhost');
        return url.searchParams.get('token');
    } catch {
        return null;
    }
}

function authenticateSocket(ws, token) {
    const payload = verifyAccessToken(token);
    if (!payload) {
        ws.close(1008, 'Token inválido o expirado');
        return false;
    }

    ws.isAuthenticated = true;
    ws.userId = String(payload.sub);
    ws.username = payload.username || '';

    if (ws.readyState === WebSocket.OPEN) {
        ws.send(
            JSON.stringify({
                type: 'CONNECTED',
                payload: {
                    userId: ws.userId,
                    username: ws.username,
                },
                timestamp: new Date().toISOString(),
            })
        );
    }

    return true;
}

export function initSocketServer(httpServer) {
    if (wss) return wss;

    wss = new WebSocketServer({ server: httpServer });

    wss.on('connection', (ws, req) => {
        ws.isAlive = true;
        ws.isAuthenticated = false;
        ws.userId = null;

        ws.on('pong', () => {
            ws.isAlive = true;
        });

        ws.on('error', (err) => {
            console.error('[WS] Error en conexión WebSocket:', err.message);
        });

        const queryToken = extractTokenFromRequest(req);
        if (queryToken) {
            authenticateSocket(ws, queryToken);
        } else {
            // Permite autenticación por mensaje inicial { type: 'AUTH', token }
            const authTimer = setTimeout(() => {
                if (!ws.isAuthenticated && ws.readyState === WebSocket.OPEN) {
                    ws.close(1008, 'Tiempo de autenticación agotado');
                }
            }, AUTH_TIMEOUT_MS);

            ws.on('message', (rawData) => {
                let parsed;
                try {
                    parsed = JSON.parse(rawData.toString());
                } catch {
                    if (!ws.isAuthenticated) {
                        clearTimeout(authTimer);
                        ws.close(1008, 'Mensaje de autenticación inválido');
                    }
                    return;
                }

                if (parsed?.type === 'AUTH') {
                    clearTimeout(authTimer);
                    authenticateSocket(ws, parsed.token);
                    return;
                }

                if (parsed?.type === 'PING' && ws.isAuthenticated && ws.readyState === WebSocket.OPEN) {
                    ws.send(JSON.stringify({ type: 'PONG', timestamp: new Date().toISOString() }));
                    return;
                }

                if (!ws.isAuthenticated) {
                    clearTimeout(authTimer);
                    ws.close(1008, 'Cliente no autenticado');
                }
            });

            ws.on('close', () => {
                clearTimeout(authTimer);
            });
            return;
        }

        // Si se autenticó por query string, también soporta refresco de token o PING por mensaje
        ws.on('message', (rawData) => {
            try {
                const parsed = JSON.parse(rawData.toString());
                if (parsed?.type === 'PING' && ws.readyState === WebSocket.OPEN) {
                    ws.send(JSON.stringify({ type: 'PONG', timestamp: new Date().toISOString() }));
                } else if (parsed?.type === 'AUTH' && parsed.token) {
                    authenticateSocket(ws, parsed.token);
                }
            } catch {
                // Ignorar frames JSON malformados de clientes ya autenticados
            }
        });
    });

    heartbeatInterval = setInterval(() => {
        if (!wss) return;
        for (const client of wss.clients) {
            if (!client.isAlive) {
                client.terminate();
                continue;
            }
            client.isAlive = false;
            client.ping();
        }
    }, HEARTBEAT_MS);

    wss.on('close', () => {
        if (heartbeatInterval) {
            clearInterval(heartbeatInterval);
            heartbeatInterval = null;
        }
    });

    return wss;
}

export function notifyUsers(userIds, event) {
    if (!wss || !event?.type) return;

    const recipients = new Set(
        (Array.isArray(userIds) ? userIds : [userIds])
            .filter(Boolean)
            .map((id) => String(id))
    );

    if (recipients.size === 0) return;

    const serialized = JSON.stringify({
        type: event.type,
        payload: event.payload ?? null,
        timestamp: new Date().toISOString(),
    });

    for (const client of wss.clients) {
        if (
            client.readyState === WebSocket.OPEN &&
            client.isAuthenticated &&
            client.userId &&
            recipients.has(String(client.userId))
        ) {
            try {
                client.send(serialized);
            } catch (err) {
                console.error('[WS] Error al enviar evento a cliente:', err.message);
            }
        }
    }
}

export function closeSocketServer() {
    if (heartbeatInterval) {
        clearInterval(heartbeatInterval);
        heartbeatInterval = null;
    }
    if (wss) {
        wss.close();
        wss = null;
    }
}
