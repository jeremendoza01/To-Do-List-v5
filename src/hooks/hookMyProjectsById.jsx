import { useCallback, useEffect, useState } from "react";
import { supabase } from "../utils/supabase";
import { useAuth } from "../auth/useAuth";
import { canAccessProject } from "../utils/userScope";

export const useFetchProjectsById = (projectId) => {
    const { user } = useAuth();
    const userId = user?._id || user?.id;
    const [state, setState] = useState({
        data: null,
        loading: true,
    });

    const fetchProject = useCallback(async () => {
        if (!projectId || !userId) {
            setState({ data: null, loading: false });
            return;
        }

        setState((prev) => ({ ...prev, loading: true }));
        try {
            const { data, error } = await supabase
                .from("projects")
                .select("*")
                .eq("id", projectId)
                .maybeSingle();

            if (error || !data || !canAccessProject(data, userId)) {
                setState({ data: null, loading: false });
                return;
            }

            setState({
                data: {
                    ...data,
                    _id: data.id,
                    members: data.members || [],
                },
                loading: false,
            });
        } catch {
            setState({ data: null, loading: false });
        }
    }, [projectId, userId]);

    useEffect(() => {
        fetchProject();
    }, [fetchProject]);

    return { ...state, refetch: fetchProject };
};
