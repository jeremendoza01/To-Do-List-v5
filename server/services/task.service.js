import { storyModel } from '../models/story.model.js';
import { taskModel } from '../models/task.model.js';
import { notifyUsers } from '../ws/socketServer.js';
import { AppError } from '../utils/AppError.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import { assertUuid } from '../utils/validators.js';
import { assertProjectAccess, getProjectRecipients } from './access.helper.js';

export const taskService = {
    async listTasksByStory(userId, storyId, queryParams) {
        const cleanStoryId = assertUuid(storyId, 'ID de historia');
        const storyWithProject = await storyModel.findByIdWithProject(cleanStoryId);

        if (!storyWithProject) {
            throw new AppError('Historia no encontrada.', 404, 'STORY_NOT_FOUND');
        }

        assertProjectAccess(storyWithProject.project_owner, storyWithProject.project_members, userId);

        const { page, limit, offset } = parsePagination(queryParams);
        const { rows, total } = await taskModel.findByStoryPaginated(cleanStoryId, { limit, offset });

        return {
            data: rows,
            meta: buildPaginationMeta({ page, limit, total }),
        };
    },

    async createTask(userId, storyId, { name, description = '', done = false, due = null }) {
        const cleanStoryId = assertUuid(storyId, 'ID de historia');
        const storyWithProject = await storyModel.findByIdWithProject(cleanStoryId);

        if (!storyWithProject) {
            throw new AppError('Historia no encontrada.', 404, 'STORY_NOT_FOUND');
        }

        assertProjectAccess(storyWithProject.project_owner, storyWithProject.project_members, userId);

        const cleanName = String(name || '').trim();
        if (!cleanName) {
            throw new AppError('El nombre de la tarea es obligatorio.', 400, 'MISSING_NAME');
        }

        const created = await taskModel.create({
            storyId: cleanStoryId,
            name: cleanName,
            description: String(description || '').trim(),
            done: Boolean(done),
            due: due || null,
        });

        const recipients = getProjectRecipients(
            storyWithProject.project_owner,
            storyWithProject.project_members
        );
        notifyUsers(recipients, {
            type: 'TASK_CREATED',
            payload: {
                ...created,
                epic_id: storyWithProject.epic_id,
                project_id: storyWithProject.project_id,
            },
        });

        return created;
    },

    async updateTask(userId, taskId, { name, description, done, due }) {
        const cleanTaskId = assertUuid(taskId, 'ID de tarea');
        const existing = await taskModel.findByIdWithProject(cleanTaskId);

        if (!existing) {
            throw new AppError('Tarea no encontrada.', 404, 'TASK_NOT_FOUND');
        }

        assertProjectAccess(existing.project_owner, existing.project_members, userId);

        const updates = {};
        if (name !== undefined) {
            const cleanName = String(name).trim();
            if (!cleanName) {
                throw new AppError('El nombre de la tarea no puede estar vacío.', 400, 'INVALID_NAME');
            }
            updates.name = cleanName;
        }
        if (description !== undefined) {
            updates.description = String(description).trim();
        }
        if (done !== undefined) {
            updates.done = Boolean(done);
        }
        if (due !== undefined) {
            updates.due = due || null;
        }

        const updated = await taskModel.update(cleanTaskId, updates);
        const recipients = getProjectRecipients(existing.project_owner, existing.project_members);
        notifyUsers(recipients, {
            type: 'TASK_UPDATED',
            payload: {
                ...updated,
                epic_id: existing.epic_id,
                project_id: existing.project_id,
            },
        });

        return updated;
    },

    async deleteTask(userId, taskId) {
        const cleanTaskId = assertUuid(taskId, 'ID de tarea');
        const existing = await taskModel.findByIdWithProject(cleanTaskId);

        if (!existing) {
            throw new AppError('Tarea no encontrada.', 404, 'TASK_NOT_FOUND');
        }

        assertProjectAccess(existing.project_owner, existing.project_members, userId);

        const recipients = getProjectRecipients(existing.project_owner, existing.project_members);
        await taskModel.remove(cleanTaskId);

        notifyUsers(recipients, {
            type: 'TASK_DELETED',
            payload: {
                id: cleanTaskId,
                story_id: existing.story_id,
                epic_id: existing.epic_id,
                project_id: existing.project_id,
            },
        });
    },
};
