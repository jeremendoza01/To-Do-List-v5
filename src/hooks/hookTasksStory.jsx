import { useCallback, useEffect, useState } from "react";
import { supabase } from "../utils/supabase";

export const useFetchTasksStory = (storyId) => {
    const [state, setState] = useState({
        data: [],
        loading: true,
    });

    const fetchTasks = useCallback(async () => {
        if (!storyId) {
            setState({ data: [], loading: false });
            return;
        }

        setState((prev) => ({ ...prev, loading: true }));
        try {
            const { data, error } = await supabase
                .from("tasks")
                .select("*")
                .eq("story_id", storyId)
                .order("created", { ascending: true });

            if (error) {
                console.error("Error fetching tasks:", error);
                setState({ data: [], loading: false });
                return;
            }

            const normalized = (data || []).map((t) => ({
                ...t,
                _id: t.id,
                story: t.story_id,
            }));

            setState({ data: normalized, loading: false });
        } catch (error) {
            console.error("Error fetching tasks:", error);
            setState({ data: [], loading: false });
        }
    }, [storyId]);

    useEffect(() => {
        fetchTasks();
    }, [fetchTasks]);

    return {
        data: state.data,
        loading: state.loading,
        refetch: fetchTasks,
    };
};
