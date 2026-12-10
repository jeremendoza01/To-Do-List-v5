import { Router } from 'express';
import { taskController } from '../controllers/task.controller.js';
import { verifyToken } from '../middlewares/verifyToken.js';

const router = Router();

router.use(verifyToken);

router.patch('/:taskId', taskController.update);
router.delete('/:taskId', taskController.remove);

export default router;
