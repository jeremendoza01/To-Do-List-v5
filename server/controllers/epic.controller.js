import { epicService } from '../services/epic.service.js';

export const epicController = {
    async listAccessible(req, res, next) {
        try {
            const result = await epicService.listAccessibleEpics(req.user.sub, req.query);
            return res.status(200).json(result);
        } catch (err) {
            return next(err);
        }
    },

    async listByProject(req, res, next) {
        try {
            const result = await epicService.listEpicsByProject(
                req.user.sub,
                req.params.projectId,
                req.query
            );
            return res.status(200).json(result);
        } catch (err) {
            return next(err);
        }
    },

    async getById(req, res, next) {
        try {
            const epic = await epicService.getEpicById(req.user.sub, req.params.epicId);
            return res.status(200).json({ data: epic });
        } catch (err) {
            return next(err);
        }
    },

    async create(req, res, next) {
        try {
            const epic = await epicService.createEpic(
                req.user.sub,
                req.params.projectId,
                req.body || {}
            );
            return res
                .status(201)
                .location(`/api/v1/epics/${epic.id}`)
                .json({ data: epic });
        } catch (err) {
            return next(err);
        }
    },

    async update(req, res, next) {
        try {
            const updated = await epicService.updateEpic(
                req.user.sub,
                req.params.epicId,
                req.body || {}
            );
            return res.status(200).json({ data: updated });
        } catch (err) {
            return next(err);
        }
    },

    async remove(req, res, next) {
        try {
            await epicService.deleteEpic(req.user.sub, req.params.epicId);
            return res.status(204).send();
        } catch (err) {
            return next(err);
        }
    },
};
