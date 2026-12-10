import { Router } from 'express';
import { epicController } from '../controllers/epic.controller.js';
import { storyController } from '../controllers/story.controller.js';
import { verifyToken } from '../middlewares/verifyToken.js';

const router = Router();

router.use(verifyToken);

router.get('/', epicController.listAccessible);
router.get('/:epicId', epicController.getById);
router.put('/:epicId', epicController.update);
router.delete('/:epicId', epicController.remove);

// Recursos anidados: Historias de la épica
router.get('/:epicId/stories', storyController.listByEpic);
router.post('/:epicId/stories', storyController.create);

export default router;
