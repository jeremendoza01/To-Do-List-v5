import { useEffect, useState } from "react";
import { supabase } from "../utils/supabase";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const useFetchUsersById = (usersIds) => {
    const [state, setState] = useState({
        data: [],
        loading: true,
    });

    useEffect(() => {
        const fetchMembers = async () => {
            const idsArray = (Array.isArray(usersIds) ? usersIds : [usersIds])
                .filter(Boolean)
                .filter((id) => UUID_REGEX.test(String(id)));

            if (idsArray.length === 0) {
                setState({ data: [], loading: false });
                return;
            }

            try {
                const { data, error } = await supabase
                    .from("users")
                    .select("id, username, email, first_name, last_name")
                    .in("id", idsArray);

                if (error || !data) {
                    setState({ data: [], loading: false });
                    return;
                }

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
                setState({ data: [], loading: false });
            }
        };

        if (usersIds) {
            fetchMembers();
        } else {
            setState({ data: [], loading: false });
        }
    }, [usersIds]);

    return state;
};
