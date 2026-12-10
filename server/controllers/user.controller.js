import { userService } from '../services/user.service.js';

export const userController = {
    async listByIds(req, res, next) {
        try {
            const users = await userService.getSharedUsersByIds(req.user.sub, req.query.ids);
            return res.status(200).json({ data: users });
        } catch (err) {
            return next(err);
        }
    },

    async updateMe(req, res, next) {
        try {
            const updated = await userService.updateMyProfile(req.user.sub, req.body || {});
            return res.status(200).json({ data: updated });
        } catch (err) {
            return next(err);
        }
    },
};
