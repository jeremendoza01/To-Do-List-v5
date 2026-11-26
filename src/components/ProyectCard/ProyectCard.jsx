import { Link } from "react-router-dom";
import "./styles.css";

const ProyectCard = ({ project }) => {
    if (!project) {
        return null;
    }

    return (
        <Link to={`/my-projects/${project._id}`} className="link-project">
            <div className="card-project">
                <div className="card-project-icon">{project.icon || "📁"}</div>
                <div className="card-project-body">
                    <h2 className="name-proyect">{project.name}</h2>
                    <p className="desc-proyect">
                        {project.description || "Sin descripción"}
                    </p>
                </div>
                <span className="card-project-cta">Ver proyecto →</span>
            </div>
        </Link>
    );
};

export default ProyectCard;
