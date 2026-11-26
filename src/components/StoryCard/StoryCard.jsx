import { Link } from "react-router-dom";
import "./styles-StoryCard.css"

export const StoryCard = ({ story, projectId, epicId }) => {
    const resolvedEpicId = epicId || story?.epic;
    const targetPath = projectId && resolvedEpicId
        ? `/my-projects/${projectId}/${resolvedEpicId}/${story._id}`
        : `/my-stories/${story._id}`;

    return (
        <Link
            to={targetPath}
            className="link">
            <div className="story-card">
                <p className="name">{story.name}</p>
                <p className="description">
                    {story.description}
                </p>
            </div>
        </Link>
    );
};