import { epicModel } from '../models/epic.model.js';
import { storyModel } from '../models/story.model.js';
import { notifyUsers } from '../ws/socketServer.js';
import { AppError } from '../utils/AppError.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import { assertUuid, normalizeUuidArray, VALID_STORY_STATUSES } from '../utils/validators.js';
import { assertProjectAccess, getProjectRecipients } from './access.helper.js';

function resolveStoryStatus(status) {
    const clean = String(status || 'Por hacer').trim();
    if (!VALID_STORY_STATUSES.includes(clean)) {
        throw new AppError(
            `Estado inválido. Valores permitidos: ${VALID_STORY_STATUSES.join(', ')}.`,
            400,
            'INVALID_STATUS'
        );
    }
    return clean;
}

export const storyService = {
    async listAccessibleStories(userId, queryParams) {
        const { page, limit, offset } = parsePagination(queryParams);
        const mine = queryParams?.mine === 'true' || queryParams?.mine === '1';
        const { rows, total } = await storyModel.findAccessiblePaginated(userId, { limit, offset, mine });

        return {
            data: rows,
            meta: buildPaginationMeta({ page, limit, total }),
        };
    },

    async listStoriesByEpic(userId, epicId, queryParams) {
        const cleanEpicId = assertUuid(epicId, 'ID de épica');
        const epicWithProject = await epicModel.findByIdWithProject(cleanEpicId);

        if (!epicWithProject) {
            throw new AppError('Épica no encontrada.', 404, 'EPIC_NOT_FOUND');
        }

        assertProjectAccess(epicWithProject.project_owner, epicWithProject.project_members, userId);

        const { page, limit, offset } = parsePagination(queryParams);
        const { rows, total } = await storyModel.findByEpicPaginated(cleanEpicId, { limit, offset });

        return {
            data: rows,
            meta: buildPaginationMeta({ page, limit, total }),
        };
    },

    async getStoryById(userId, storyId) {
        const cleanStoryId = assertUuid(storyId, 'ID de historia');
        const record = await storyModel.findByIdWithProject(cleanStoryId);

        if (!record) {
            throw new AppError('Historia no encontrada.', 404, 'STORY_NOT_FOUND');
        }

        assertProjectAccess(record.project_owner, record.project_members, userId);

        const { project_owner: _owner, project_members: _members, ...story } = record;
        return story;
    },

    async createStory(userId, epicId, { name, description = '', icon = '📝', status = 'Por hacer', points = 0, assigned_to, assignedTo }) {
        const cleanEpicId = assertUuid(epicId, 'ID de épica');
        const epicWithProject = await epicModel.findByIdWithProject(cleanEpicId);

        if (!epicWithProject) {
            throw new AppError('Épica no encontrada.', 404, 'EPIC_NOT_FOUND');
        }

        assertProjectAccess(epicWithProject.project_owner, epicWithProject.project_members, userId);

        const cleanName = String(name || '').trim();
        if (!cleanName) {
            throw new AppError('El título de la historia es obligatorio.', 400, 'MISSING_NAME');
        }

        const validStatus = resolveStoryStatus(status);
        const parsedPoints = Number.isFinite(Number(points)) ? Math.max(0, Math.round(Number(points))) : 0;
        const rawAssignees = assigned_to ?? assignedTo;
        const normalizedAssignees = Array.isArray(rawAssignees)
            ? normalizeUuidArray(rawAssignees)
            : [userId];

        const now = new Date();
        const started = validStatus === 'En progreso' || validStatus === 'Finalizada' ? now : null;
        const finished = validStatus === 'Finalizada' ? now : null;

        const created = await storyModel.create({
            epicId: cleanEpicId,
            name: cleanName,
            description: String(description || '').trim() || 'Sin descripción',
            icon: String(icon || '📝').trim() || '📝',
            owner: userId,
            assignedTo: normalizedAssignees,
            status: validStatus,
            points: parsedPoints,
            started,
            finished,
        });

        const recipients = getProjectRecipients(
            epicWithProject.project_owner,
            epicWithProject.project_members
        );
        notifyUsers(recipients, {
            type: 'STORY_CREATED',
            payload: { ...created, project_id: epicWithProject.project_id },
        });

        return created;
    },

    async updateStory(userId, storyId, { name, description, icon, status, points, assigned_to, assignedTo }) {
        const cleanStoryId = assertUuid(storyId, 'ID de historia');
        const existing = await storyModel.findByIdWithProject(cleanStoryId);

        if (!existing) {
            throw new AppError('Historia no encontrada.', 404, 'STORY_NOT_FOUND');
        }

        assertProjectAccess(existing.project_owner, existing.project_members, userId);

        const updates = {};
        if (name !== undefined) {
            const cleanName = String(name).trim();
            if (!cleanName) {
                throw new AppError('El título de la historia no puede estar vacío.', 400, 'INVALID_NAME');
            }
            updates.name = cleanName;
        }
        if (description !== undefined) {
            updates.description = String(description).trim();
        }
        if (icon !== undefined) {
            updates.icon = String(icon).trim() || '📝';
        }
        if (points !== undefined) {
            const parsedPoints = Number(points);
            if (!Number.isFinite(parsedPoints) || parsedPoints < 0) {
                throw new AppError('Los puntos deben ser un número mayor o igual a 0.', 400, 'INVALID_POINTS');
            }
            updates.points = Math.round(parsedPoints);
        }
        if (assigned_to !== undefined || assignedTo !== undefined) {
            updates.assignedTo = normalizeUuidArray(assigned_to ?? assignedTo);
        }
        if (status !== undefined) {
            const validStatus = resolveStoryStatus(status);
            updates.status = validStatus;
            const now = new Date();
            if (validStatus === 'En progreso') {
                if (!existing.started) updates.started = now;
                updates.finished = null;
            } else if (validStatus === 'Finalizada') {
                if (!existing.started) updates.started = now;
                updates.finished = now;
            } else if (validStatus === 'Por hacer') {
                updates.finished = null;
            }
        }

        const updated = await storyModel.update(cleanStoryId, updates);
        const recipients = getProjectRecipients(existing.project_owner, existing.project_members);
        notifyUsers(recipients, {
            type: 'STORY_UPDATED',
            payload: { ...updated, project_id: existing.project_id },
        });

        return updated;
    },

    async deleteStory(userId, storyId) {
        const cleanStoryId = assertUuid(storyId, 'ID de historia');
        const existing = await storyModel.findByIdWithProject(cleanStoryId);

        if (!existing) {
            throw new AppError('Historia no encontrada.', 404, 'STORY_NOT_FOUND');
        }

        assertProjectAccess(existing.project_owner, existing.project_members, userId);

        const recipients = getProjectRecipients(existing.project_owner, existing.project_members);
        await storyModel.remove(cleanStoryId);

        notifyUsers(recipients, {
            type: 'STORY_DELETED',
            payload: {
                id: cleanStoryId,
                epic_id: existing.epic_id,
                project_id: existing.project_id,
            },
        });
    },
};
