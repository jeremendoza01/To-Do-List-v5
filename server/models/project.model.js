import { pool, formatArrayColumnParam } from '../config/database.js';

const PROJECT_ACCESS_PREDICATE =
    `(p.owner::text = $1::text OR COALESCE(to_jsonb(p.members), '[]'::jsonb) ? $1::text)`;

export const projectModel = {
    async findAccessiblePaginated(userId, { limit, offset }, db = pool) {
        const [dataRes, countRes] = await Promise.all([
            db.query(
                `SELECT p.id, p.name, p.description, p.icon, p.owner, p.members, p.created_at
                   FROM public.projects p
                  WHERE ${PROJECT_ACCESS_PREDICATE}
                  ORDER BY p.created_at DESC NULLS LAST, p.id DESC
                  LIMIT $2 OFFSET $3`,
                [userId, limit, offset]
            ),
            db.query(
                `SELECT COUNT(*)::int AS total
                   FROM public.projects p
                  WHERE ${PROJECT_ACCESS_PREDICATE}`,
                [userId]
            ),
        ]);

        return {
            rows: dataRes.rows,
            total: countRes.rows[0]?.total || 0,
        };
    },

    async findAllAccessible(userId, db = pool) {
        const { rows } = await db.query(
            `SELECT p.id, p.name, p.description, p.icon, p.owner, p.members, p.created_at
               FROM public.projects p
              WHERE ${PROJECT_ACCESS_PREDICATE}
              ORDER BY p.created_at DESC NULLS LAST, p.id DESC`,
            [userId]
        );
        return rows;
    },

    async findById(projectId, db = pool) {
        const { rows } = await db.query(
            `SELECT id, name, description, icon, owner, members, created_at
               FROM public.projects
              WHERE id = $1
              LIMIT 1`,
            [projectId]
        );
        return rows[0] || null;
    },

    async create({ name, description, icon, owner, members }, db = pool) {
        const membersParam = await formatArrayColumnParam('projects', 'members', members, db);
        const { rows } = await db.query(
            `INSERT INTO public.projects (name, description, icon, owner, members)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id, name, description, icon, owner, members, created_at`,
            [name, description, icon, owner, membersParam]
        );
        return rows[0];
    },

    async update(projectId, { name, description, icon, members }, db = pool) {
        const fields = [];
        const values = [];
        let idx = 1;

        if (name !== undefined) {
            fields.push(`name = $${idx++}`);
            values.push(name);
        }
        if (description !== undefined) {
            fields.push(`description = $${idx++}`);
            values.push(description);
        }
        if (icon !== undefined) {
            fields.push(`icon = $${idx++}`);
            values.push(icon);
        }
        if (members !== undefined) {
            const membersParam = await formatArrayColumnParam('projects', 'members', members, db);
            fields.push(`members = $${idx++}`);
            values.push(membersParam);
        }

        if (fields.length === 0) {
            return this.findById(projectId, db);
        }

        values.push(projectId);
        const { rows } = await db.query(
            `UPDATE public.projects
                SET ${fields.join(', ')}
              WHERE id = $${idx}
              RETURNING id, name, description, icon, owner, members, created_at`,
            values
        );
        return rows[0] || null;
    },

    async remove(projectId, db = pool) {
        const { rows } = await db.query(
            `DELETE FROM public.projects
              WHERE id = $1
              RETURNING id, name, description, icon, owner, members, created_at`,
            [projectId]
        );
        return rows[0] || null;
    },
};
