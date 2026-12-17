import { useCallback, useEffect, useRef, useState } from "react";
import { HiOutlineCheckCircle, HiOutlineExclamationCircle, HiOutlineInformationCircle, HiOutlineX } from "react-icons/hi";
import { ToastContext } from "./useToast";
import "./Toast.css";

const DEFAULT_DURATION_MS = 3200;

export const ToastProvider = ({ children }) => {
    const [toasts, setToasts] = useState([]);
    const timersRef = useRef(new Map());

    const dismissToast = useCallback((id) => {
        const timer = timersRef.current.get(id);
        if (timer) {
            window.clearTimeout(timer);
            timersRef.current.delete(id);
        }
        setToasts((prev) => prev.filter((item) => item.id !== id));
    }, []);

    const showToast = useCallback(
        (message, variant = "success", duration = DEFAULT_DURATION_MS) => {
            if (!message) return;
            const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
            setToasts((prev) => [...prev.slice(-3), { id, message, variant }]);

            const timer = window.setTimeout(() => {
                dismissToast(id);
            }, duration);
            timersRef.current.set(id, timer);
        },
        [dismissToast]
    );

    useEffect(() => {
        const activeTimers = timersRef.current;
        return () => {
            for (const timer of activeTimers.values()) {
                window.clearTimeout(timer);
            }
            activeTimers.clear();
        };
    }, []);

    return (
        <ToastContext.Provider value={{ showToast }}>
            {children}
            {toasts.length > 0 && (
                <div className="toast-viewport" role="status" aria-live="polite">
                    {toasts.map((toast) => (
                        <div key={toast.id} className={`toast-item toast-${toast.variant}`}>
                            <span className="toast-icon" aria-hidden="true">
                                {toast.variant === "error" ? (
                                    <HiOutlineExclamationCircle />
                                ) : toast.variant === "info" ? (
                                    <HiOutlineInformationCircle />
                                ) : (
                                    <HiOutlineCheckCircle />
                                )}
                            </span>
                            <span className="toast-message">{toast.message}</span>
                            <button
                                type="button"
                                className="toast-close"
                                onClick={() => dismissToast(toast.id)}
                                aria-label="Cerrar notificación"
                            >
                                <HiOutlineX />
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </ToastContext.Provider>
    );
};
