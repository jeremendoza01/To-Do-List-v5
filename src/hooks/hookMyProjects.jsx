import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../auth/useAuth";
import { apiClient } from "../services/apiClient";

export const useFetchProjects = () => {
    const { isAuthenticated } = useAuth();
    const [state, setState] = useState({
        data: [],
        meta: null,
        loading: true,
        error: null,
    });

    const getProjects = useCallback(async ({ silent = false } = {}) => {
        if (!isAuthenticated) {
            setState({ data: [], meta: null, loading: false, error: null });
            return;
        }

        if (!silent) {
            setState((prev) => ({ ...prev, loading: true, error: null }));
        }

        try {
            const { data = [], meta = null } = await apiClient.get("/projects?page=1&limit=100");
            setState({
                data: data.map((proj) => ({
                    ...proj,
                    _id: proj.id,
                    members: proj.members || [],
                })),
                meta,
                loading: false,
                error: null,
            });
        } catch (error) {
            console.error("Error fetching projects:", error.message);
            setState((prev) => ({
                data: silent ? prev.data : [],
                meta: silent ? prev.meta : null,
                loading: false,
                error: error.message,
            }));
        }
    }, [isAuthenticated]);

    useEffect(() => {
        getProjects();
    }, [getProjects]);

    return { ...state, refetch: getProjects };
};
