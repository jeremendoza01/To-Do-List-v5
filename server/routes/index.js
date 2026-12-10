import { Router } from 'express';
import authRoutes from './auth.routes.js';
import usersRoutes from './users.routes.js';
import projectsRoutes from './projects.routes.js';
import epicsRoutes from './epics.routes.js';
import storiesRoutes from './stories.routes.js';
import tasksRoutes from './tasks.routes.js';
import dashboardRoutes from './dashboard.routes.js';

const router = Router();

router.get('/health', (_req, res) => {
    res.status(200).json({
        data: {
            status: 'ok',
            service: 'task-tracker-api',
            timestamp: new Date().toISOString(),
            uptimeSeconds: Math.round(process.uptime()),
        },
    });
});

router.use('/auth', authRoutes);
router.use('/users', usersRoutes);
router.use('/projects', projectsRoutes);
router.use('/epics', epicsRoutes);
router.use('/stories', storiesRoutes);
router.use('/tasks', tasksRoutes);
router.use('/dashboard', dashboardRoutes);

export default router;
