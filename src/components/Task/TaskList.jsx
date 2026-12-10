import { getTaskStatusMeta } from "../../utils/statusHelpers";
import "./TaskList.css";

export const TaskList = ({ tasks, onDeleteTask, onEditTask, onToggleTask }) => {
    return (
        <div className="task-list-container">
            <ul>
                {tasks.map((task) => {
                    const statusMeta = getTaskStatusMeta(task.done);
                    return (
                        <li
                            key={task._id}
                            className={`task-item ${statusMeta.className} ${task.done ? "task-done" : ""}`}
                        >
                            <div className="div-name-description">
                                <label className="task-check-row">
                                    {onToggleTask && (
                                        <input
                                            type="checkbox"
                                            checked={Boolean(task.done)}
                                            onChange={() => onToggleTask(task)}
                                        />
                                    )}
                                    <div className="task-info-body">
                                        <div className="task-name-row">
                                            <span className="task-name">{task.name}</span>
                                            <span className={`status-badge ${statusMeta.className}`}>
                                                <span className="status-dot" />
                                                {statusMeta.label}
                                            </span>
                                        </div>
                                        {task.description && (
                                            <span className="task-description">
                                                {task.description}
                                            </span>
                                        )}
                                    </div>
                                </label>
                            </div>
                            <div className="task-buttons">
                                <button
                                    type="button"
                                    className="button-edit"
                                    onClick={() => onEditTask(task)}
                                >
                                    Modificar
                                </button>
                                <button
                                    type="button"
                                    className="button-delete"
                                    onClick={() => onDeleteTask(task._id)}
                                >
                                    Eliminar
                                </button>
                            </div>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
};
