import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../auth/useAuth";
import { fetchUserScope } from "../utils/userScope";

export const useFetchProjects = () => {
    const { user } = useAuth();
    const userId = user?._id || user?.id;
    const [state, setState] = useState({
        data: [],
        loading: true,
        error: null,
    });

    const getProjects = useCallback(async () => {
        setState((prev) => ({ ...prev, loading: true, error: null }));
        try {
            const { projects } = await fetchUserScope(userId);

            setState({
                data: projects.map((proj) => ({
                    ...proj,
                    _id: proj.id,
                    members: proj.members || [],
                })),
                loading: false,
                error: null,
            });
        } catch (error) {
            console.error("Error fetching projects:", error.message);
            setState({
                data: [],
                loading: false,
                error: error.message,
            });
        }
    }, [userId]);

    useEffect(() => {
        getProjects();
    }, [getProjects]);

    return { ...state, refetch: getProjects };
};
