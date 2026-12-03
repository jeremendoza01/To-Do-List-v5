import { useCallback, useEffect, useState } from "react";
import { supabase } from "../utils/supabase";
import { useAuth } from "../auth/useAuth";
import { canAccessProject } from "../utils/userScope";

export const useFetchStoryById = (idStory) => {
    const { user } = useAuth();
    const userId = user?._id || user?.id;
    const [state, setState] = useState({
        data: null,
        loading: true,
    });

    const fetchStory = useCallback(async () => {
        if (!idStory || !userId) {
            setState({ data: null, loading: false });
            return;
        }

        setState((prev) => ({ ...prev, loading: true }));
        try {
            const { data, error } = await supabase
                .from("stories")
                .select("*")
                .eq("id", idStory)
                .maybeSingle();

            if (error || !data) {
                setState({ data: null, loading: false });
                return;
            }

            const { data: epic } = await supabase
                .from("epics")
                .select("project_id")
                .eq("id", data.epic_id)
                .maybeSingle();

            const { data: project } = epic
                ? await supabase
                      .from("projects")
                      .select("owner, members")
                      .eq("id", epic.project_id)
                      .maybeSingle()
                : { data: null };

            if (!canAccessProject(project, userId)) {
                setState({ data: null, loading: false });
                return;
            }

            setState({
                data: {
                    ...data,
                    _id: data.id,
                    epic: data.epic_id,
                    assignedTo: data.assigned_to || [],
                },
                loading: false,
            });
        } catch (err) {
            console.error(err);
            setState({ data: null, loading: false });
        }
    }, [idStory, userId]);

    useEffect(() => {
        fetchStory();
    }, [fetchStory]);

    return { ...state, refetch: fetchStory };
};
