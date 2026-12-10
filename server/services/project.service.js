import { withTransaction } from '../config/database.js';
import { projectModel } from '../models/project.model.js';
import { epicModel } from '../models/epic.model.js';
import { storyModel } from '../models/story.model.js';
import { taskModel } from '../models/task.model.js';
import { notifyUsers } from '../ws/socketServer.js';
import { AppError } from '../utils/AppError.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import { assertUuid, normalizeUuidArray } from '../utils/validators.js';
import {
    assertProjectAccess,
    assertProjectOwner,
    getProjectRecipients,
} from './access.helper.js';

export const projectService = {
    async listProjects(userId, queryParams) {
        const { page, limit, offset } = parsePagination(queryParams);
        const { rows, total } = await projectModel.findAccessiblePaginated(userId, { limit, offset });

        return {
            data: rows,
            meta: buildPaginationMeta({ page, limit, total }),
        };
    },

    async getProjectById(userId, projectId) {
        const cleanId = assertUuid(projectId, 'ID de proyecto');
        const project = await projectModel.findById(cleanId);

        if (!project) {
            throw new AppError('Proyecto no encontrado.', 404, 'PROJECT_NOT_FOUND');
        }

        assertProjectAccess(project.owner, project.members, userId);
        return project;
    },

    async createProject(userId, { name, description = '', icon = '📁', members }) {
        const cleanName = String(name || '').trim();
        if (!cleanName) {
            throw new AppError('El nombre del proyecto es obligatorio.', 400, 'MISSING_NAME');
        }

        const cleanDesc = String(description || '').trim() || 'Sin descripción';
        const cleanIcon = String(icon || '📁').trim() || '📁';
        const normalizedMembers = normalizeUuidArray([userId, ...(Array.isArray(members) ? members : [])]);

        const { project, initialEpic } = await withTransaction(async (client) => {
            const createdProject = await projectModel.create(
                {
                    name: cleanName,
                    description: cleanDesc,
                    icon: cleanIcon,
                    owner: userId,
                    members: normalizedMembers,
                },
                client
            );

            const createdEpic = await epicModel.create(
                {
                    projectId: createdProject.id,
                    name: 'Épica Principal',
                    description: `Módulo inicial de ${createdProject.name}`,
                    icon: '📌',
                },
                client
            );

            return { project: createdProject, initialEpic: createdEpic };
        });

        const recipients = getProjectRecipients(project.owner, project.members);
        notifyUsers(recipients, { type: 'PROJECT_CREATED', payload: project });
        notifyUsers(recipients, { type: 'EPIC_CREATED', payload: initialEpic });

        return project;
    },

    async createSampleProject(userId) {
        const { project, epics, stories, tasks } = await withTransaction(async (client) => {
            const createdProject = await projectModel.create(
                {
                    name: 'Proyecto de Ejemplo: App de Tareas',
                    description: 'Proyecto de demostración con épicas, historias y tareas ya cargadas.',
                    icon: '🚀',
                    owner: userId,
                    members: [userId],
                },
                client
            );

            const createdEpics = await epicModel.createMany(
                [
                    {
                        projectId: createdProject.id,
                        name: 'Autenticación',
                        description: 'Registro e inicio de sesión de usuarios',
                        icon: '🔐',
                    },
                    {
                        projectId: createdProject.id,
                        name: 'Gestión de Tareas',
                        description: 'Crear, editar y completar tareas',
                        icon: '✅',
                    },
                ],
                client
            );

            const [authEpic, tasksEpic] = createdEpics;
            const now = new Date();

            const registerStory = await storyModel.create(
                {
                    epicId: authEpic.id,
                    name: 'Registro de usuario',
                    description: 'Como visitante quiero crear una cuenta para guardar mis proyectos',
                    icon: '📝',
                    owner: userId,
                    assignedTo: [userId],
                    status: 'Finalizada',
                    points: 3,
                    started: now,
                    finished: now,
                },
                client
            );

            const loginStory = await storyModel.create(
                {
                    epicId: authEpic.id,
                    name: 'Inicio de sesión',
                    description: 'Como usuario quiero ingresar con mi usuario y contraseña',
                    icon: '📝',
                    owner: userId,
                    assignedTo: [userId],
                    status: 'En progreso',
                    points: 2,
                    started: now,
                    finished: null,
                },
                client
            );

            const manageStory = await storyModel.create(
                {
                    epicId: tasksEpic.id,
                    name: 'Crear y editar tareas',
                    description: 'Como usuario quiero administrar las tareas de una historia',
                    icon: '📝',
                    owner: userId,
                    assignedTo: [userId],
                    status: 'Por hacer',
                    points: 5,
                    started: null,
                    finished: null,
                },
                client
            );

            const createdTasks = await taskModel.createMany(
                [
                    {
                        storyId: registerStory.id,
                        name: 'Diseñar formulario',
                        description: 'Campos de nombre, usuario y contraseña',
                        done: true,
                    },
                    {
                        storyId: registerStory.id,
                        name: 'Validar datos',
                        description: 'Mínimo de caracteres y confirmación de contraseña',
                        done: true,
                    },
                    {
                        storyId: loginStory.id,
                        name: 'Maquetar pantalla de login',
                        description: 'Versión responsiva con modo noche',
                        done: true,
                    },
                    {
                        storyId: loginStory.id,
                        name: 'Manejar errores',
                        description: 'Mostrar mensaje ante credenciales incorrectas',
                        done: false,
                    },
                    {
                        storyId: manageStory.id,
                        name: 'Formulario de nueva tarea',
                        description: 'Nombre y descripción',
                        done: false,
                    },
                    {
                        storyId: manageStory.id,
                        name: 'Marcar como completada',
                        description: 'Checkbox con persistencia',
                        done: false,
                    },
                ],
                client
            );

            return {
                project: createdProject,
                epics: createdEpics,
                stories: [registerStory, loginStory, manageStory],
                tasks: createdTasks,
            };
        });

        const recipients = getProjectRecipients(project.owner, project.members);
        notifyUsers(recipients, {
            type: 'PROJECT_CREATED',
            payload: { ...project, epicsCount: epics.length, storiesCount: stories.length, tasksCount: tasks.length },
        });

        return project;
    },

    async updateProject(userId, projectId, { name, description, icon, members }) {
        const cleanId = assertUuid(projectId, 'ID de proyecto');
        const existing = await projectModel.findById(cleanId);

        if (!existing) {
            throw new AppError('Proyecto no encontrado.', 404, 'PROJECT_NOT_FOUND');
        }

        assertProjectOwner(existing.owner, userId);

        const updates = {};
        if (name !== undefined) {
            const cleanName = String(name).trim();
            if (!cleanName) {
                throw new AppError('El nombre del proyecto no puede estar vacío.', 400, 'INVALID_NAME');
            }
            updates.name = cleanName;
        }
        if (description !== undefined) {
            updates.description = String(description).trim();
        }
        if (icon !== undefined) {
            updates.icon = String(icon).trim() || '📁';
        }
        if (members !== undefined) {
            updates.members = normalizeUuidArray([existing.owner, ...(Array.isArray(members) ? members : [])]);
        }

        const updated = await projectModel.update(cleanId, updates);

        const recipients = new Set([
            ...getProjectRecipients(existing.owner, existing.members),
            ...getProjectRecipients(updated.owner, updated.members),
        ]);
        notifyUsers([...recipients], { type: 'PROJECT_UPDATED', payload: updated });

        return updated;
    },

    async deleteProject(userId, projectId) {
        const cleanId = assertUuid(projectId, 'ID de proyecto');
        const existing = await projectModel.findById(cleanId);

        if (!existing) {
            throw new AppError('Proyecto no encontrado.', 404, 'PROJECT_NOT_FOUND');
        }

        assertProjectOwner(existing.owner, userId);

        const recipients = getProjectRecipients(existing.owner, existing.members);
        await projectModel.remove(cleanId);

        notifyUsers(recipients, {
            type: 'PROJECT_DELETED',
            payload: { id: cleanId },
        });
    },
};
