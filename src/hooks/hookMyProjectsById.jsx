import { useCallback, useEffect, useState } from "react";
import { supabase } from "../utils/supabase";

export const useFetchProjectsById = (projectId) => {
    const [state, setState] = useState({
        data: null,
        loading: true,
    });

    const fetchProject = useCallback(async () => {
        if (!projectId) {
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

            if (error || !data) {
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
    }, [projectId]);

    useEffect(() => {
        fetchProject();
    }, [fetchProject]);

    return { ...state, refetch: fetchProject };
};
