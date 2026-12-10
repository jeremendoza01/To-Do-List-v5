import { pool, formatArrayColumnParam } from '../config/database.js';

const STORY_COLUMNS =
    'id, epic_id, name, description, icon, owner, assigned_to, status, points, created, started, finished';

export const storyModel = {
    async findAccessiblePaginated(userId, { limit, offset, mine = false }, db = pool) {
        const params = [userId];
        let whereClause = `(p.owner::text = $1::text OR COALESCE(to_jsonb(p.members), '[]'::jsonb) ? $1::text)`;

        if (mine) {
            whereClause += ` AND s.owner::text = $1::text`;
        }

        const [dataRes, countRes] = await Promise.all([
            db.query(
                `SELECT s.id, s.epic_id, s.name, s.description, s.icon, s.owner, s.assigned_to,
                        s.status, s.points, s.created, s.started, s.finished,
                        e.project_id
                   FROM public.stories s
                   JOIN public.epics e ON e.id = s.epic_id
                   JOIN public.projects p ON p.id = e.project_id
                  WHERE ${whereClause}
                  ORDER BY s.created DESC NULLS LAST, s.id DESC
                  LIMIT $2 OFFSET $3`,
                [...params, limit, offset]
            ),
            db.query(
                `SELECT COUNT(*)::int AS total
                   FROM public.stories s
                   JOIN public.epics e ON e.id = s.epic_id
                   JOIN public.projects p ON p.id = e.project_id
                  WHERE ${whereClause}`,
                params
            ),
        ]);

        return {
            rows: dataRes.rows,
            total: countRes.rows[0]?.total || 0,
        };
    },

    async findByEpicPaginated(epicId, { limit, offset }, db = pool) {
        const [dataRes, countRes] = await Promise.all([
            db.query(
                `SELECT ${STORY_COLUMNS}
                   FROM public.stories
                  WHERE epic_id = $1
                  ORDER BY created ASC NULLS LAST, id ASC
                  LIMIT $2 OFFSET $3`,
                [epicId, limit, offset]
            ),
            db.query(
                `SELECT COUNT(*)::int AS total
                   FROM public.stories
                  WHERE epic_id = $1`,
                [epicId]
            ),
        ]);

        return {
            rows: dataRes.rows,
            total: countRes.rows[0]?.total || 0,
        };
    },

    async findByEpicIds(epicIds, db = pool) {
        if (!Array.isArray(epicIds) || epicIds.length === 0) {
            return [];
        }

        const { rows } = await db.query(
            `SELECT ${STORY_COLUMNS}
               FROM public.stories
              WHERE epic_id = ANY($1::uuid[])
              ORDER BY created DESC NULLS LAST, id DESC`,
            [epicIds]
        );
        return rows;
    },

    async findById(storyId, db = pool) {
        const { rows } = await db.query(
            `SELECT ${STORY_COLUMNS}
               FROM public.stories
              WHERE id = $1
              LIMIT 1`,
            [storyId]
        );
        return rows[0] || null;
    },

    async findByIdWithProject(storyId, db = pool) {
        const { rows } = await db.query(
            `SELECT s.id, s.epic_id, s.name, s.description, s.icon, s.owner, s.assigned_to,
                    s.status, s.points, s.created, s.started, s.finished,
                    e.project_id,
                    p.owner AS project_owner, p.members AS project_members
               FROM public.stories s
               JOIN public.epics e ON e.id = s.epic_id
               JOIN public.projects p ON p.id = e.project_id
              WHERE s.id = $1
              LIMIT 1`,
            [storyId]
        );
        return rows[0] || null;
    },

    async create(
        { epicId, name, description, icon, owner, assignedTo, status, points, started = null, finished = null },
        db = pool
    ) {
        const assignedParam = await formatArrayColumnParam('stories', 'assigned_to', assignedTo, db);
        const { rows } = await db.query(
            `INSERT INTO public.stories
                (epic_id, name, description, icon, owner, assigned_to, status, points, started, finished)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
             RETURNING ${STORY_COLUMNS}`,
            [epicId, name, description, icon, owner, assignedParam, status, points, started, finished]
        );
        return rows[0];
    },

    async update(storyId, { name, description, icon, status, points, assignedTo, started, finished }, db = pool) {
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
        if (status !== undefined) {
            fields.push(`status = $${idx++}`);
            values.push(status);
        }
        if (points !== undefined) {
            fields.push(`points = $${idx++}`);
            values.push(points);
        }
        if (assignedTo !== undefined) {
            const assignedParam = await formatArrayColumnParam('stories', 'assigned_to', assignedTo, db);
            fields.push(`assigned_to = $${idx++}`);
            values.push(assignedParam);
        }
        if (started !== undefined) {
            fields.push(`started = $${idx++}`);
            values.push(started);
        }
        if (finished !== undefined) {
            fields.push(`finished = $${idx++}`);
            values.push(finished);
        }

        if (fields.length === 0) {
            return this.findById(storyId, db);
        }

        values.push(storyId);
        const { rows } = await db.query(
            `UPDATE public.stories
                SET ${fields.join(', ')}
              WHERE id = $${idx}
              RETURNING ${STORY_COLUMNS}`,
            values
        );
        return rows[0] || null;
    },

    async remove(storyId, db = pool) {
        const { rows } = await db.query(
            `DELETE FROM public.stories
              WHERE id = $1
              RETURNING ${STORY_COLUMNS}`,
            [storyId]
        );
        return rows[0] || null;
    },
};
