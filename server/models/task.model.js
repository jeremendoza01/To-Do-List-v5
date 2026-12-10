import { pool } from '../config/database.js';

const TASK_COLUMNS = 'id, story_id, name, description, done, created, due';

export const taskModel = {
    async findByStoryPaginated(storyId, { limit, offset }, db = pool) {
        const [dataRes, countRes] = await Promise.all([
            db.query(
                `SELECT ${TASK_COLUMNS}
                   FROM public.tasks
                  WHERE story_id = $1
                  ORDER BY created ASC NULLS LAST, id ASC
                  LIMIT $2 OFFSET $3`,
                [storyId, limit, offset]
            ),
            db.query(
                `SELECT COUNT(*)::int AS total
                   FROM public.tasks
                  WHERE story_id = $1`,
                [storyId]
            ),
        ]);

        return {
            rows: dataRes.rows,
            total: countRes.rows[0]?.total || 0,
        };
    },

    async findByStoryIds(storyIds, db = pool) {
        if (!Array.isArray(storyIds) || storyIds.length === 0) {
            return [];
        }

        const { rows } = await db.query(
            `SELECT ${TASK_COLUMNS}
               FROM public.tasks
              WHERE story_id = ANY($1::uuid[])
              ORDER BY created DESC NULLS LAST, id DESC`,
            [storyIds]
        );
        return rows;
    },

    async findByIdWithProject(taskId, db = pool) {
        const { rows } = await db.query(
            `SELECT t.id, t.story_id, t.name, t.description, t.done, t.created, t.due,
                    s.epic_id,
                    e.project_id,
                    p.owner AS project_owner, p.members AS project_members
               FROM public.tasks t
               JOIN public.stories s ON s.id = t.story_id
               JOIN public.epics e ON e.id = s.epic_id
               JOIN public.projects p ON p.id = e.project_id
              WHERE t.id = $1
              LIMIT 1`,
            [taskId]
        );
        return rows[0] || null;
    },

    async create({ storyId, name, description, done = false, due = null }, db = pool) {
        const { rows } = await db.query(
            `INSERT INTO public.tasks (story_id, name, description, done, due)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING ${TASK_COLUMNS}`,
            [storyId, name, description, done, due]
        );
        return rows[0];
    },

    async createMany(tasks, db = pool) {
        if (!Array.isArray(tasks) || tasks.length === 0) return [];

        const placeholders = [];
        const values = [];
        let idx = 1;

        for (const task of tasks) {
            placeholders.push(`($${idx++}, $${idx++}, $${idx++}, $${idx++})`);
            values.push(task.storyId, task.name, task.description, Boolean(task.done));
        }

        const { rows } = await db.query(
            `INSERT INTO public.tasks (story_id, name, description, done)
             VALUES ${placeholders.join(', ')}
             RETURNING ${TASK_COLUMNS}`,
            values
        );
        return rows;
    },

    async update(taskId, { name, description, done, due }, db = pool) {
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
        if (done !== undefined) {
            fields.push(`done = $${idx++}`);
            values.push(Boolean(done));
        }
        if (due !== undefined) {
            fields.push(`due = $${idx++}`);
            values.push(due);
        }

        if (fields.length === 0) {
            const { rows } = await db.query(
                `SELECT ${TASK_COLUMNS} FROM public.tasks WHERE id = $1 LIMIT 1`,
                [taskId]
            );
            return rows[0] || null;
        }

        values.push(taskId);
        const { rows } = await db.query(
            `UPDATE public.tasks
                SET ${fields.join(', ')}
              WHERE id = $${idx}
              RETURNING ${TASK_COLUMNS}`,
            values
        );
        return rows[0] || null;
    },

    async remove(taskId, db = pool) {
        const { rows } = await db.query(
            `DELETE FROM public.tasks
              WHERE id = $1
              RETURNING ${TASK_COLUMNS}`,
            [taskId]
        );
        return rows[0] || null;
    },
};
