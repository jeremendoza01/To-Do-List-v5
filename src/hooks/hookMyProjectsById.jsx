import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../auth/useAuth";
import { apiClient } from "../services/apiClient";

export const useFetchProjectsById = (projectId) => {
    const { isAuthenticated } = useAuth();
    const [state, setState] = useState({
        data: null,
        loading: true,
        error: null,
    });

    const fetchProject = useCallback(async ({ silent = false } = {}) => {
        if (!projectId || !isAuthenticated) {
            setState({ data: null, loading: false, error: null });
            return;
        }

        if (!silent) {
            setState((prev) => ({ ...prev, loading: true, error: null }));
        }

        try {
            const { data } = await apiClient.get(`/projects/${projectId}`);
            if (!data) {
                setState({ data: null, loading: false, error: null });
                return;
            }

            setState({
                data: {
                    ...data,
                    _id: data.id,
                    members: data.members || [],
                },
                loading: false,
                error: null,
            });
        } catch (error) {
            setState({ data: null, loading: false, error: error.message });
        }
    }, [projectId, isAuthenticated]);

    useEffect(() => {
        fetchProject();
    }, [fetchProject]);

    return { ...state, refetch: fetchProject };
};
