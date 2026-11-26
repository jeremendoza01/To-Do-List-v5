import { useCallback, useEffect, useState } from "react";
import { supabase } from "../utils/supabase";

export const useFetchProjects = () => {
    const [state, setState] = useState({
        data: [],
        loading: true,
        error: null,
    });

    const getProjects = useCallback(async () => {
        setState((prev) => ({ ...prev, loading: true, error: null }));
        try {
            const { data, error } = await supabase
                .from("projects")
                .select("*")
                .order("created_at", { ascending: false });

            if (error) throw error;

            const normalized = (data || []).map((proj) => ({
                ...proj,
                _id: proj.id,
                members: proj.members || [],
            }));

            setState({
                data: normalized,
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
    }, []);

    useEffect(() => {
        getProjects();
    }, [getProjects]);

    return { ...state, refetch: getProjects };
};
