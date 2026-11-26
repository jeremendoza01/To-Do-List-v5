import { Link } from "react-router-dom";
import "./styles-StoryCard.css";

export const StoryCard = ({ story, projectId, epicId }) => {
    const resolvedEpicId = epicId || story?.epic;
    const targetPath =
        projectId && resolvedEpicId
            ? `/my-projects/${projectId}/${resolvedEpicId}/${story._id}`
            : `/my-stories/${story._id}`;

    return (
        <Link to={targetPath} className="link">
            <div className="story-card">
                <div className="story-card-top">
                    <span className="story-icon">{story.icon || "📝"}</span>
                    <span className="story-status-pill">
                        {story.status || "Por hacer"}
                    </span>
                </div>
                <h3 className="name">{story.name}</h3>
                <p className="description">
                    {story.description || "Sin descripción"}
                </p>
                <div className="story-card-footer">
                    <span className="story-points">
                        {story.points ?? 0} pts
                    </span>
                    <span className="story-cta">Ver tareas →</span>
                </div>
            </div>
        </Link>
    );
};
