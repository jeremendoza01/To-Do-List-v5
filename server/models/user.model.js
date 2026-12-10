import { pool } from '../config/database.js';

const PUBLIC_USER_COLUMNS = 'id, username, email, first_name, last_name, role, created_at';

export const userModel = {
    async findById(id, db = pool) {
        const { rows } = await db.query(
            `SELECT ${PUBLIC_USER_COLUMNS}
               FROM public.users
              WHERE id = $1
              LIMIT 1`,
            [id]
        );
        return rows[0] || null;
    },

    async findByUsername(username, db = pool) {
        const { rows } = await db.query(
            `SELECT ${PUBLIC_USER_COLUMNS}
               FROM public.users
              WHERE lower(username) = lower($1)
              LIMIT 1`,
            [username]
        );
        return rows[0] || null;
    },

    async findByIdentifierWithPassword(identifier, db = pool) {
        const { rows } = await db.query(
            `SELECT id, username, email, first_name, last_name, password_hash, role, created_at
               FROM public.users
              WHERE lower(username) = lower($1)
                 OR (email IS NOT NULL AND lower(email) = lower($1))
              LIMIT 1`,
            [identifier]
        );
        return rows[0] || null;
    },

    async create({ username, email, firstName, lastName, passwordHash, role = 'USER' }, db = pool) {
        const { rows } = await db.query(
            `INSERT INTO public.users (username, email, first_name, last_name, password_hash, role)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING ${PUBLIC_USER_COLUMNS}`,
            [username, email || null, firstName, lastName, passwordHash, role]
        );
        return rows[0];
    },

    async updateProfile(id, { firstName, lastName }, db = pool) {
        const { rows } = await db.query(
            `UPDATE public.users
                SET first_name = $2,
                    last_name = $3
              WHERE id = $1
              RETURNING ${PUBLIC_USER_COLUMNS}`,
            [id, firstName, lastName]
        );
        return rows[0] || null;
    },

    async findSharedUsersByIds(requesterId, targetIds, db = pool) {
        if (!Array.isArray(targetIds) || targetIds.length === 0) {
            return [];
        }

        const { rows } = await db.query(
            `SELECT u.id, u.username, u.email, u.first_name, u.last_name
               FROM public.users u
              WHERE u.id = ANY($2::uuid[])
                AND (
                    u.id::text = $1::text
                    OR EXISTS (
                        SELECT 1
                          FROM public.projects p
                         WHERE (p.owner::text = $1::text OR COALESCE(to_jsonb(p.members), '[]'::jsonb) ? $1::text)
                           AND (p.owner::text = u.id::text OR COALESCE(to_jsonb(p.members), '[]'::jsonb) ? u.id::text)
                    )
                )
              ORDER BY u.first_name NULLS LAST, u.username ASC`,
            [requesterId, targetIds]
        );

        return rows;
    },
};
