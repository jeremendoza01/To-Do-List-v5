import { Link } from "react-router-dom";
import "./styles-EpicCard.css";

export const EpicCard = ({ epic }) => {
    return (
        <Link
            to={`/my-projects/${epic.project}/${epic._id}`}
            className="epic-link"
        >
            <div className="card-epic">
                <div className="card-epic-header">
                    <span className="icon-epic-badge">{epic.icon || "📌"}</span>
                    <span className="epic-tag">Épica</span>
                </div>
                <h2 className="name-epic">{epic.name}</h2>
                <p className="description-epic">
                    {epic.description || "Sin descripción"}
                </p>
                <span className="epic-cta">Ver historias →</span>
            </div>
        </Link>
    );
};
