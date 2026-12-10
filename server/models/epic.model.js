import { pool } from '../config/database.js';

export const epicModel = {
    async findByProjectPaginated(projectId, { limit, offset }, db = pool) {
        const [dataRes, countRes] = await Promise.all([
            db.query(
                `SELECT id, project_id, name, description, icon, created_at
                   FROM public.epics
                  WHERE project_id = $1
                  ORDER BY created_at ASC NULLS LAST, id ASC
                  LIMIT $2 OFFSET $3`,
                [projectId, limit, offset]
            ),
            db.query(
                `SELECT COUNT(*)::int AS total
                   FROM public.epics
                  WHERE project_id = $1`,
                [projectId]
            ),
        ]);

        return {
            rows: dataRes.rows,
            total: countRes.rows[0]?.total || 0,
        };
    },

    async findAccessiblePaginated(userId, { limit, offset }, db = pool) {
        const accessFilter = `(p.owner::text = $1::text OR COALESCE(to_jsonb(p.members), '[]'::jsonb) ? $1::text)`;
        const [dataRes, countRes] = await Promise.all([
            db.query(
                `SELECT e.id, e.project_id, e.name, e.description, e.icon, e.created_at
                   FROM public.epics e
                   JOIN public.projects p ON p.id = e.project_id
                  WHERE ${accessFilter}
                  ORDER BY e.created_at DESC NULLS LAST, e.id DESC
                  LIMIT $2 OFFSET $3`,
                [userId, limit, offset]
            ),
            db.query(
                `SELECT COUNT(*)::int AS total
                   FROM public.epics e
                   JOIN public.projects p ON p.id = e.project_id
                  WHERE ${accessFilter}`,
                [userId]
            ),
        ]);

        return {
            rows: dataRes.rows,
            total: countRes.rows[0]?.total || 0,
        };
    },

    async findByProjectIds(projectIds, db = pool) {
        if (!Array.isArray(projectIds) || projectIds.length === 0) {
            return [];
        }

        const { rows } = await db.query(
            `SELECT id, project_id, name, description, icon, created_at
               FROM public.epics
              WHERE project_id = ANY($1::uuid[])
              ORDER BY created_at DESC NULLS LAST, id DESC`,
            [projectIds]
        );
        return rows;
    },

    async findById(epicId, db = pool) {
        const { rows } = await db.query(
            `SELECT id, project_id, name, description, icon, created_at
               FROM public.epics
              WHERE id = $1
              LIMIT 1`,
            [epicId]
        );
        return rows[0] || null;
    },

    async findByIdWithProject(epicId, db = pool) {
        const { rows } = await db.query(
            `SELECT e.id, e.project_id, e.name, e.description, e.icon, e.created_at,
                    p.owner AS project_owner, p.members AS project_members
               FROM public.epics e
               JOIN public.projects p ON p.id = e.project_id
              WHERE e.id = $1
              LIMIT 1`,
            [epicId]
        );
        return rows[0] || null;
    },

    async create({ projectId, name, description, icon }, db = pool) {
        const { rows } = await db.query(
            `INSERT INTO public.epics (project_id, name, description, icon)
             VALUES ($1, $2, $3, $4)
             RETURNING id, project_id, name, description, icon, created_at`,
            [projectId, name, description, icon]
        );
        return rows[0];
    },

    async createMany(epics, db = pool) {
        if (!Array.isArray(epics) || epics.length === 0) return [];

        const placeholders = [];
        const values = [];
        let idx = 1;

        for (const epic of epics) {
            placeholders.push(`($${idx++}, $${idx++}, $${idx++}, $${idx++})`);
            values.push(epic.projectId, epic.name, epic.description, epic.icon);
        }

        const { rows } = await db.query(
            `INSERT INTO public.epics (project_id, name, description, icon)
             VALUES ${placeholders.join(', ')}
             RETURNING id, project_id, name, description, icon, created_at`,
            values
        );
        return rows;
    },

    async update(epicId, { name, description, icon }, db = pool) {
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

        if (fields.length === 0) {
            return this.findById(epicId, db);
        }

        values.push(epicId);
        const { rows } = await db.query(
            `UPDATE public.epics
                SET ${fields.join(', ')}
              WHERE id = $${idx}
              RETURNING id, project_id, name, description, icon, created_at`,
            values
        );
        return rows[0] || null;
    },

    async remove(epicId, db = pool) {
        const { rows } = await db.query(
            `DELETE FROM public.epics
              WHERE id = $1
              RETURNING id, project_id, name, description, icon, created_at`,
            [epicId]
        );
        return rows[0] || null;
    },
};
