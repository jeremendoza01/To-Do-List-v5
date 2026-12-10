import { getAccessToken, getApiBaseUrl, refreshAccessToken } from "./apiClient";

const INITIAL_RECONNECT_MS = 1000;
const MAX_RECONNECT_MS = 15000;

function resolveWebSocketUrl() {
    const envWsUrl = import.meta.env.VITE_WS_URL;
    if (envWsUrl) {
        return envWsUrl.replace(/\/+$/, "");
    }

    try {
        const apiUrl = new URL(getApiBaseUrl());
        const wsProtocol = apiUrl.protocol === "https:" ? "wss:" : "ws:";
        return `${wsProtocol}//${apiUrl.host}`;
    } catch {
        const wsProtocol = window.location.protocol === "https:" ? "wss:" : "ws:";
        return `${wsProtocol}//localhost:3000`;
    }
}

class RealtimeWebSocketClient {
    constructor() {
        this.socket = null;
        this.shouldReconnect = false;
        this.reconnectAttempts = 0;
        this.reconnectTimer = null;
        this.status = "disconnected"; // 'connected' | 'reconnecting' | 'disconnected'
        this.eventListeners = new Set();
        this.statusListeners = new Set();
    }

    setStatus(nextStatus) {
        if (this.status === nextStatus) return;
        this.status = nextStatus;
        for (const listener of this.statusListeners) {
            listener(nextStatus);
        }
    }

    subscribeEvents(listener) {
        this.eventListeners.add(listener);
        return () => {
            this.eventListeners.delete(listener);
        };
    }

    subscribeStatus(listener) {
        this.statusListeners.add(listener);
        listener(this.status);
        return () => {
            this.statusListeners.delete(listener);
        };
    }

    connect() {
        this.shouldReconnect = true;
        this.clearReconnectTimer();

        if (
            this.socket &&
            (this.socket.readyState === WebSocket.OPEN ||
                this.socket.readyState === WebSocket.CONNECTING)
        ) {
            return;
        }

        const token = getAccessToken();
        if (!token) {
            this.setStatus("disconnected");
            return;
        }

        this.setStatus("reconnecting");

        let ws;
        try {
            ws = new WebSocket(resolveWebSocketUrl());
        } catch {
            this.scheduleReconnect(false);
            return;
        }

        this.socket = ws;

        ws.onopen = () => {
            if (this.socket !== ws) return;
            const latestToken = getAccessToken();
            if (!latestToken) {
                ws.close(1000, "Sin token activo");
                return;
            }
            ws.send(JSON.stringify({ type: "AUTH", token: latestToken }));
        };

        ws.onmessage = (event) => {
            if (this.socket !== ws) return;
            let parsed;
            try {
                parsed = JSON.parse(event.data);
            } catch {
                return;
            }

            if (parsed?.type === "CONNECTED") {
                this.reconnectAttempts = 0;
                this.setStatus("connected");
                return;
            }

            if (parsed?.type === "PONG") {
                return;
            }

            for (const listener of this.eventListeners) {
                try {
                    listener(parsed);
                } catch (err) {
                    console.error("[WS] Error en suscriptor de evento:", err);
                }
            }
        };

        ws.onerror = () => {
            // El evento close siguiente gestionará la reconexión con backoff
        };

        ws.onclose = (event) => {
            if (this.socket === ws) {
                this.socket = null;
            }

            if (!this.shouldReconnect) {
                this.setStatus("disconnected");
                return;
            }

            this.setStatus("reconnecting");
            const authRejected = event.code === 1008;
            this.scheduleReconnect(authRejected);
        };
    }

    sendAuthRefresh(token) {
        if (this.socket && this.socket.readyState === WebSocket.OPEN && token) {
            this.socket.send(JSON.stringify({ type: "AUTH", token }));
        }
    }

    scheduleReconnect(tryTokenRefresh) {
        if (!this.shouldReconnect) return;
        this.clearReconnectTimer();

        const delay = Math.min(
            INITIAL_RECONNECT_MS * 2 ** this.reconnectAttempts,
            MAX_RECONNECT_MS
        );
        this.reconnectAttempts += 1;

        this.reconnectTimer = setTimeout(async () => {
            this.reconnectTimer = null;
            if (!this.shouldReconnect) return;

            if (tryTokenRefresh) {
                try {
                    await refreshAccessToken();
                } catch {
                    this.disconnect();
                    return;
                }
            }

            this.connect();
        }, delay);
    }

    clearReconnectTimer() {
        if (this.reconnectTimer) {
            clearTimeout(this.reconnectTimer);
            this.reconnectTimer = null;
        }
    }

    disconnect() {
        this.shouldReconnect = false;
        this.reconnectAttempts = 0;
        this.clearReconnectTimer();

        if (this.socket) {
            const ws = this.socket;
            this.socket = null;
            ws.onopen = null;
            ws.onmessage = null;
            ws.onerror = null;
            ws.onclose = null;
            if (
                ws.readyState === WebSocket.OPEN ||
                ws.readyState === WebSocket.CONNECTING
            ) {
                ws.close(1000, "Cierre de sesión");
            }
        }

        this.setStatus("disconnected");
    }
}

export const wsClient = new RealtimeWebSocketClient();
