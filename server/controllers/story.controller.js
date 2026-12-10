import { storyService } from '../services/story.service.js';

export const storyController = {
    async listAccessible(req, res, next) {
        try {
            const result = await storyService.listAccessibleStories(req.user.sub, req.query);
            return res.status(200).json(result);
        } catch (err) {
            return next(err);
        }
    },

    async listByEpic(req, res, next) {
        try {
            const result = await storyService.listStoriesByEpic(
                req.user.sub,
                req.params.epicId,
                req.query
            );
            return res.status(200).json(result);
        } catch (err) {
            return next(err);
        }
    },

    async getById(req, res, next) {
        try {
            const story = await storyService.getStoryById(req.user.sub, req.params.storyId);
            return res.status(200).json({ data: story });
        } catch (err) {
            return next(err);
        }
    },

    async create(req, res, next) {
        try {
            const story = await storyService.createStory(
                req.user.sub,
                req.params.epicId,
                req.body || {}
            );
            return res
                .status(201)
                .location(`/api/v1/stories/${story.id}`)
                .json({ data: story });
        } catch (err) {
            return next(err);
        }
    },

    async update(req, res, next) {
        try {
            const updated = await storyService.updateStory(
                req.user.sub,
                req.params.storyId,
                req.body || {}
            );
            return res.status(200).json({ data: updated });
        } catch (err) {
            return next(err);
        }
    },

    async remove(req, res, next) {
        try {
            await storyService.deleteStory(req.user.sub, req.params.storyId);
            return res.status(204).send();
        } catch (err) {
            return next(err);
        }
    },
};
