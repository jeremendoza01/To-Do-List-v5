import { useEffect, useRef } from "react";
import { HiOutlinePencilAlt, HiOutlineX, HiPlus } from "react-icons/hi";
import "./TaskModal.css";

export const TaskModal = ({
    isOpen,
    mode = "create",
    name,
    description,
    onNameChange,
    onDescriptionChange,
    onSubmit,
    onClose,
    submitting = false,
    error = "",
}) => {
    const inputRef = useRef(null);
    const isEdit = mode === "edit";

    useEffect(() => {
        if (!isOpen) return undefined;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        const focusTimer = window.setTimeout(() => {
            inputRef.current?.focus();
        }, 10);

        const handleKeyDown = (event) => {
            if (event.key === "Escape" && !submitting) {
                onClose();
            }
        };

        window.addEventListener("keydown", handleKeyDown);

        return () => {
            window.clearTimeout(focusTimer);
            window.removeEventListener("keydown", handleKeyDown);
            document.body.style.overflow = previousOverflow;
        };
    }, [isOpen, submitting, onClose]);

    if (!isOpen) return null;

    const handleBackdropMouseDown = (event) => {
        if (event.target === event.currentTarget && !submitting) {
            onClose();
        }
    };

    return (
        <div
            className="task-modal-overlay"
            onMouseDown={handleBackdropMouseDown}
            role="presentation"
        >
            <div
                className="task-modal-card"
                role="dialog"
                aria-modal="true"
                aria-labelledby="task-modal-title"
                aria-describedby="task-modal-subtitle"
            >
                <div className="task-modal-header">
                    <div className="task-modal-heading">
                        <span className="task-modal-icon" aria-hidden="true">
                            {isEdit ? <HiOutlinePencilAlt /> : <HiPlus />}
                        </span>
                        <div>
                            <h3 id="task-modal-title" className="task-modal-title">
                                {isEdit ? "Editar Tarea" : "Agregar Nueva Tarea"}
                            </h3>
                            <p id="task-modal-subtitle" className="task-modal-subtitle">
                                {isEdit
                                    ? "Actualizá el nombre o los detalles de esta tarea."
                                    : "Sumá una tarea concreta para avanzar en esta historia."}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        className="task-modal-close"
                        onClick={onClose}
                        disabled={submitting}
                        aria-label="Cerrar ventana"
                        title="Cerrar (Esc)"
                    >
                        <HiOutlineX />
                    </button>
                </div>

                <form onSubmit={onSubmit} className="task-modal-form">
                    <div className="task-modal-body">
                        {error && <div className="form-error-banner">{error}</div>}

                        <div className="task-modal-field">
                            <label htmlFor="task-name-input">
                                Nombre de la tarea{" "}
                                <span className="task-modal-required" aria-hidden="true">
                                    *
                                </span>
                            </label>
                            <input
                                id="task-name-input"
                                ref={inputRef}
                                type="text"
                                placeholder="Ej. Implementar validación del formulario"
                                value={name || ""}
                                onChange={(e) => onNameChange(e.target.value)}
                                maxLength={160}
                                required
                                disabled={submitting}
                            />
                        </div>

                        <div className="task-modal-field">
                            <label htmlFor="task-desc-input">
                                Descripción{" "}
                                <span className="task-modal-optional">(opcional)</span>
                            </label>
                            <textarea
                                id="task-desc-input"
                                rows={3}
                                placeholder="Agregá detalles, notas o criterios de aceptación..."
                                value={description || ""}
                                onChange={(e) => onDescriptionChange(e.target.value)}
                                disabled={submitting}
                            />
                        </div>
                    </div>

                    <div className="task-modal-footer">
                        <button
                            type="button"
                            className="btn-outline"
                            onClick={onClose}
                            disabled={submitting}
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            className="btn-primary"
                            disabled={submitting || !String(name || "").trim()}
                        >
                            {submitting
                                ? "Guardando..."
                                : isEdit
                                  ? "Guardar Cambios"
                                  : "Crear Tarea"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
