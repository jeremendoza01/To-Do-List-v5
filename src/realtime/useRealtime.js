import { createContext, useContext, useEffect, useRef } from "react";

export const RealtimeContext = createContext({
    status: "disconnected",
    subscribe: () => () => {},
});

export const useRealtime = () => useContext(RealtimeContext);

/**
 * Suscribe un componente a una lista de tipos de eventos WebSocket (o todos si se omite).
 */
export const useRealtimeEvent = (eventTypes, handler) => {
    const { subscribe } = useRealtime();
    const handlerRef = useRef(handler);

    useEffect(() => {
        handlerRef.current = handler;
    }, [handler]);

    const typesKey = Array.isArray(eventTypes) ? eventTypes.join(",") : String(eventTypes || "*");

    useEffect(() => {
        const allowed = typesKey === "*" ? null : new Set(typesKey.split(",").filter(Boolean));
        return subscribe((event) => {
            if (!event?.type) return;
            if (!allowed || allowed.has(event.type)) {
                handlerRef.current?.(event);
            }
        });
    }, [subscribe, typesKey]);
};
