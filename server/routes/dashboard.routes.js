import { Router } from 'express';
import { dashboardController } from '../controllers/dashboard.controller.js';
import { verifyToken } from '../middlewares/verifyToken.js';

const router = Router();

router.use(verifyToken);

router.get('/', dashboardController.getScope);

export default router;
