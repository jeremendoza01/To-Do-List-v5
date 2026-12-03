import { useCallback, useEffect, useState } from "react";
import { supabase } from "../utils/supabase";
import { useAuth } from "../auth/useAuth";
import { canAccessProject } from "../utils/userScope";

export const useFetchEpicsById = (epicId) => {
    const { user } = useAuth();
    const userId = user?._id || user?.id;
    const [state, setState] = useState({
        data: null,
        loading: true,
    });

    const fetchEpic = useCallback(async () => {
        if (!epicId || !userId) {
            setState({ data: null, loading: false });
            return;
        }

        setState((prev) => ({ ...prev, loading: true }));
        try {
            const { data, error } = await supabase
                .from("epics")
                .select("*")
                .eq("id", epicId)
                .maybeSingle();

            if (error || !data) {
                setState({ data: null, loading: false });
                return;
            }

            const { data: project } = await supabase
                .from("projects")
                .select("owner, members")
                .eq("id", data.project_id)
                .maybeSingle();

            if (!canAccessProject(project, userId)) {
                setState({ data: null, loading: false });
                return;
            }

            setState({
                data: {
                    ...data,
                    _id: data.id,
                    project: data.project_id,
                },
                loading: false,
            });
        } catch (error) {
            console.error("Error fetching epic:", error);
            setState({ data: null, loading: false });
        }
    }, [epicId, userId]);

    useEffect(() => {
        fetchEpic();
    }, [fetchEpic]);

    return { ...state, refetch: fetchEpic };
};
