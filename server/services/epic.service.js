import { projectModel } from '../models/project.model.js';
import { epicModel } from '../models/epic.model.js';
import { notifyUsers } from '../ws/socketServer.js';
import { AppError } from '../utils/AppError.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import { assertUuid } from '../utils/validators.js';
import { assertProjectAccess, getProjectRecipients } from './access.helper.js';

export const epicService = {
    async listAccessibleEpics(userId, queryParams) {
        const { page, limit, offset } = parsePagination(queryParams);
        const { rows, total } = await epicModel.findAccessiblePaginated(userId, { limit, offset });

        return {
            data: rows,
            meta: buildPaginationMeta({ page, limit, total }),
        };
    },

    async listEpicsByProject(userId, projectId, queryParams) {
        const cleanProjectId = assertUuid(projectId, 'ID de proyecto');
        const project = await projectModel.findById(cleanProjectId);

        if (!project) {
            throw new AppError('Proyecto no encontrado.', 404, 'PROJECT_NOT_FOUND');
        }

        assertProjectAccess(project.owner, project.members, userId);

        const { page, limit, offset } = parsePagination(queryParams);
        const { rows, total } = await epicModel.findByProjectPaginated(cleanProjectId, { limit, offset });

        return {
            data: rows,
            meta: buildPaginationMeta({ page, limit, total }),
        };
    },

    async getEpicById(userId, epicId) {
        const cleanEpicId = assertUuid(epicId, 'ID de épica');
        const record = await epicModel.findByIdWithProject(cleanEpicId);

        if (!record) {
            throw new AppError('Épica no encontrada.', 404, 'EPIC_NOT_FOUND');
        }

        assertProjectAccess(record.project_owner, record.project_members, userId);

        const { project_owner: _owner, project_members: _members, ...epic } = record;
        return epic;
    },

    async createEpic(userId, projectId, { name, description = '', icon = '📌' }) {
        const cleanProjectId = assertUuid(projectId, 'ID de proyecto');
        const project = await projectModel.findById(cleanProjectId);

        if (!project) {
            throw new AppError('Proyecto no encontrado.', 404, 'PROJECT_NOT_FOUND');
        }

        assertProjectAccess(project.owner, project.members, userId);

        const cleanName = String(name || '').trim();
        if (!cleanName) {
            throw new AppError('El nombre de la épica es obligatorio.', 400, 'MISSING_NAME');
        }

        const created = await epicModel.create({
            projectId: cleanProjectId,
            name: cleanName,
            description: String(description || '').trim() || 'Sin descripción',
            icon: String(icon || '📌').trim() || '📌',
        });

        const recipients = getProjectRecipients(project.owner, project.members);
        notifyUsers(recipients, { type: 'EPIC_CREATED', payload: created });

        return created;
    },

    async updateEpic(userId, epicId, { name, description, icon }) {
        const cleanEpicId = assertUuid(epicId, 'ID de épica');
        const existing = await epicModel.findByIdWithProject(cleanEpicId);

        if (!existing) {
            throw new AppError('Épica no encontrada.', 404, 'EPIC_NOT_FOUND');
        }

        assertProjectAccess(existing.project_owner, existing.project_members, userId);

        const updates = {};
        if (name !== undefined) {
            const cleanName = String(name).trim();
            if (!cleanName) {
                throw new AppError('El nombre de la épica no puede estar vacío.', 400, 'INVALID_NAME');
            }
            updates.name = cleanName;
        }
        if (description !== undefined) {
            updates.description = String(description).trim();
        }
        if (icon !== undefined) {
            updates.icon = String(icon).trim() || '📌';
        }

        const updated = await epicModel.update(cleanEpicId, updates);
        const recipients = getProjectRecipients(existing.project_owner, existing.project_members);
        notifyUsers(recipients, { type: 'EPIC_UPDATED', payload: updated });

        return updated;
    },

    async deleteEpic(userId, epicId) {
        const cleanEpicId = assertUuid(epicId, 'ID de épica');
        const existing = await epicModel.findByIdWithProject(cleanEpicId);

        if (!existing) {
            throw new AppError('Épica no encontrada.', 404, 'EPIC_NOT_FOUND');
        }

        assertProjectAccess(existing.project_owner, existing.project_members, userId);

        const recipients = getProjectRecipients(existing.project_owner, existing.project_members);
        await epicModel.remove(cleanEpicId);

        notifyUsers(recipients, {
            type: 'EPIC_DELETED',
            payload: { id: cleanEpicId, project_id: existing.project_id },
        });
    },
};
