import { useEffect, useRef } from "react";
import { HiOutlineExclamation, HiOutlineLogout, HiOutlineX } from "react-icons/hi";
import "./ConfirmModal.css";

export const ConfirmModal = ({
    isOpen,
    title = "¿Confirmar acción?",
    message = "",
    confirmLabel = "Confirmar",
    cancelLabel = "Cancelar",
    variant = "danger", // 'danger' | 'primary'
    loading = false,
    onConfirm,
    onCancel,
}) => {
    const cancelBtnRef = useRef(null);

    useEffect(() => {
        if (!isOpen) return undefined;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        const focusTimer = window.setTimeout(() => {
            cancelBtnRef.current?.focus();
        }, 10);

        const handleKeyDown = (event) => {
            if (event.key === "Escape" && !loading) {
                onCancel();
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => {
            window.clearTimeout(focusTimer);
            window.removeEventListener("keydown", handleKeyDown);
            document.body.style.overflow = previousOverflow;
        };
    }, [isOpen, loading, onCancel]);

    if (!isOpen) return null;

    const handleBackdropMouseDown = (event) => {
        if (event.target === event.currentTarget && !loading) {
            onCancel();
        }
    };

    const isDanger = variant === "danger";

    return (
        <div
            className="confirm-modal-overlay"
            onMouseDown={handleBackdropMouseDown}
            role="presentation"
        >
            <div
                className="confirm-modal-card"
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="confirm-modal-title"
                aria-describedby="confirm-modal-message"
            >
                <div className="confirm-modal-header">
                    <span
                        className={`confirm-modal-icon ${isDanger ? "is-danger" : "is-primary"}`}
                        aria-hidden="true"
                    >
                        {isDanger ? <HiOutlineExclamation /> : <HiOutlineLogout />}
                    </span>
                    <div className="confirm-modal-copy">
                        <h3 id="confirm-modal-title" className="confirm-modal-title">
                            {title}
                        </h3>
                        {message && (
                            <p id="confirm-modal-message" className="confirm-modal-message">
                                {message}
                            </p>
                        )}
                    </div>
                    <button
                        type="button"
                        className="confirm-modal-close"
                        onClick={onCancel}
                        disabled={loading}
                        aria-label="Cerrar diálogo"
                    >
                        <HiOutlineX />
                    </button>
                </div>

                <div className="confirm-modal-footer">
                    <button
                        ref={cancelBtnRef}
                        type="button"
                        className="btn-outline"
                        onClick={onCancel}
                        disabled={loading}
                    >
                        {cancelLabel}
                    </button>
                    <button
                        type="button"
                        className={isDanger ? "btn-confirm-danger" : "btn-primary"}
                        onClick={onConfirm}
                        disabled={loading}
                    >
                        {loading ? "Procesando..." : confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
};
