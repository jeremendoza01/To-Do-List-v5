import "./TaskList.css";

export const TaskList = ({ tasks, onDeleteTask, onEditTask, onToggleTask }) => {
    return (
        <div className="task-list-container">
            <ul>
                {tasks.map((task) => (
                    <li
                        key={task._id}
                        className={`task-item ${task.done ? "task-done" : ""}`}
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
                                <div>
                                    <span className="task-name">{task.name}</span>
                                    <span className="task-description">
                                        {task.description}
                                    </span>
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
                ))}
            </ul>
        </div>
    );
};
