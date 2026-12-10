import { projectService } from '../services/project.service.js';

export const projectController = {
    async list(req, res, next) {
        try {
            const result = await projectService.listProjects(req.user.sub, req.query);
            return res.status(200).json(result);
        } catch (err) {
            return next(err);
        }
    },

    async getById(req, res, next) {
        try {
            const project = await projectService.getProjectById(req.user.sub, req.params.projectId);
            return res.status(200).json({ data: project });
        } catch (err) {
            return next(err);
        }
    },

    async create(req, res, next) {
        try {
            const project = await projectService.createProject(req.user.sub, req.body || {});
            return res
                .status(201)
                .location(`/api/v1/projects/${project.id}`)
                .json({ data: project });
        } catch (err) {
            return next(err);
        }
    },

    async createSample(req, res, next) {
        try {
            const project = await projectService.createSampleProject(req.user.sub);
            return res
                .status(201)
                .location(`/api/v1/projects/${project.id}`)
                .json({ data: project });
        } catch (err) {
            return next(err);
        }
    },

    async update(req, res, next) {
        try {
            const updated = await projectService.updateProject(
                req.user.sub,
                req.params.projectId,
                req.body || {}
            );
            return res.status(200).json({ data: updated });
        } catch (err) {
            return next(err);
        }
    },

    async remove(req, res, next) {
        try {
            await projectService.deleteProject(req.user.sub, req.params.projectId);
            return res.status(204).send();
        } catch (err) {
            return next(err);
        }
    },
};
