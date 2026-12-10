export function getStoryStatusMeta(status) {
    const normalized = String(status || "")
        .trim()
        .toLowerCase();

    if (normalized === "finalizada" || normalized === "done" || normalized === "completada") {
        return {
            key: "done",
            label: "Finalizada",
            className: "status-done",
        };
    }

    if (
        normalized === "en progreso" ||
        normalized === "in_progress" ||
        normalized === "en curso"
    ) {
        return {
            key: "progress",
            label: "En progreso",
            className: "status-progress",
        };
    }

    return {
        key: "todo",
        label: "Por hacer",
        className: "status-todo",
    };
}

export function getTaskStatusMeta(done) {
    if (done) {
        return {
            key: "done",
            label: "Completada",
            className: "status-done",
        };
    }

    return {
        key: "todo",
        label: "Pendiente",
        className: "status-todo",
    };
}
