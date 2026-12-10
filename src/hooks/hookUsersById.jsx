import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../auth/useAuth";
import { apiClient } from "../services/apiClient";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const useFetchUsersById = (usersIds) => {
    const { isAuthenticated } = useAuth();
    const [state, setState] = useState({
        data: [],
        loading: true,
    });

    const idsQuery = useMemo(() => {
        const list = (Array.isArray(usersIds) ? usersIds : [usersIds])
            .filter(Boolean)
            .map((id) => String(id).trim())
            .filter((id) => UUID_REGEX.test(id));

        return [...new Set(list)].join(",");
    }, [usersIds]);

    useEffect(() => {
        let cancelled = false;

        const fetchMembers = async () => {
            if (!idsQuery || !isAuthenticated) {
                setState({ data: [], loading: false });
                return;
            }

            setState((prev) => ({ ...prev, loading: true }));
            try {
                const { data = [] } = await apiClient.get(
                    `/users?ids=${encodeURIComponent(idsQuery)}`
                );

                if (cancelled) return;

                const mapped = data.map((u) => ({
                    _id: u.id,
                    id: u.id,
                    username: u.username,
                    email: u.email,
                    name: {
                        first: u.first_name,
                        last: u.last_name,
                    },
                }));

                setState({ data: mapped, loading: false });
            } catch (error) {
                console.error(error);
                if (!cancelled) {
                    setState({ data: [], loading: false });
                }
            }
        };

        fetchMembers();

        return () => {
            cancelled = true;
        };
    }, [idsQuery, isAuthenticated]);

    return state;
};
