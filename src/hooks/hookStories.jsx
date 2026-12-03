import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../auth/useAuth";
import { fetchUserScope } from "../utils/userScope";

export const useFetchStories = () => {
    const { user } = useAuth();
    const userId = user?._id || user?.id;
    const [state, setState] = useState({
        data: [],
        loading: true,
    });

    const fetchStories = useCallback(async () => {
        setState((prev) => ({ ...prev, loading: true }));
        try {
            const { stories } = await fetchUserScope(userId, { stories: true });

            setState({
                data: stories.map((story) => ({
                    ...story,
                    _id: story.id,
                    epic: story.epic_id,
                    assignedTo: story.assigned_to || [],
                })),
                loading: false,
            });
        } catch (err) {
            console.error("Error en fetchStories:", err);
            setState({ data: [], loading: false });
        }
    }, [userId]);

    useEffect(() => {
        fetchStories();
    }, [fetchStories]);

    return { ...state, refetch: fetchStories };
};
