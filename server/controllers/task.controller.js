import { taskService } from '../services/task.service.js';

export const taskController = {
    async listByStory(req, res, next) {
        try {
            const result = await taskService.listTasksByStory(
                req.user.sub,
                req.params.storyId,
                req.query
            );
            return res.status(200).json(result);
        } catch (err) {
            return next(err);
        }
    },

    async create(req, res, next) {
        try {
            const task = await taskService.createTask(
                req.user.sub,
                req.params.storyId,
                req.body || {}
            );
            return res
                .status(201)
                .location(`/api/v1/tasks/${task.id}`)
                .json({ data: task });
        } catch (err) {
            return next(err);
        }
    },

    async update(req, res, next) {
        try {
            const updated = await taskService.updateTask(
                req.user.sub,
                req.params.taskId,
                req.body || {}
            );
            return res.status(200).json({ data: updated });
        } catch (err) {
            return next(err);
        }
    },

    async remove(req, res, next) {
        try {
            await taskService.deleteTask(req.user.sub, req.params.taskId);
            return res.status(204).send();
        } catch (err) {
            return next(err);
        }
    },
};
