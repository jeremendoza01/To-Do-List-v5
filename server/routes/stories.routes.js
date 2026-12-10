import { Router } from 'express';
import { storyController } from '../controllers/story.controller.js';
import { taskController } from '../controllers/task.controller.js';
import { verifyToken } from '../middlewares/verifyToken.js';

const router = Router();

router.use(verifyToken);

router.get('/', storyController.listAccessible);
router.get('/:storyId', storyController.getById);
router.patch('/:storyId', storyController.update);
router.delete('/:storyId', storyController.remove);

// Recursos anidados: Tareas de la historia
router.get('/:storyId/tasks', taskController.listByStory);
router.post('/:storyId/tasks', taskController.create);

export default router;
