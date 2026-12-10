import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../auth/useAuth";
import { wsClient } from "../services/wsClient";
import { RealtimeContext } from "./useRealtime";

export const RealtimeProvider = ({ children }) => {
    const { isAuthenticated, accessToken } = useAuth();
    const [status, setStatus] = useState("disconnected");

    useEffect(() => {
        return wsClient.subscribeStatus(setStatus);
    }, []);

    useEffect(() => {
        if (isAuthenticated && accessToken) {
            if (wsClient.socket && wsClient.socket.readyState === WebSocket.OPEN) {
                wsClient.sendAuthRefresh(accessToken);
            } else {
                wsClient.connect();
            }
        } else {
            wsClient.disconnect();
        }
    }, [isAuthenticated, accessToken]);

    useEffect(() => {
        return () => {
            wsClient.disconnect();
        };
    }, []);

    const subscribe = useCallback((listener) => {
        return wsClient.subscribeEvents(listener);
    }, []);

    return (
        <RealtimeContext.Provider value={{ status, subscribe }}>
            {children}
        </RealtimeContext.Provider>
    );
};
