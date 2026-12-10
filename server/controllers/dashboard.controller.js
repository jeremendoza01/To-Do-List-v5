import { dashboardService } from '../services/dashboard.service.js';

export const dashboardController = {
    async getScope(req, res, next) {
        try {
            const scope = await dashboardService.getDashboardScope(req.user.sub);
            return res.status(200).json({ data: scope });
        } catch (err) {
            return next(err);
        }
    },
};
