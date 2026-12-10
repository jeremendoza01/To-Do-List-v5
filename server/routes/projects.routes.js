import { Router } from 'express';
import { projectController } from '../controllers/project.controller.js';
import { epicController } from '../controllers/epic.controller.js';
import { verifyToken } from '../middlewares/verifyToken.js';

const router = Router();

router.use(verifyToken);

router.get('/', projectController.list);
router.post('/sample', projectController.createSample);
router.post('/', projectController.create);
router.get('/:projectId', projectController.getById);
router.put('/:projectId', projectController.update);
router.delete('/:projectId', projectController.remove);

// Recursos anidados: Épicas del proyecto
router.get('/:projectId/epics', epicController.listByProject);
router.post('/:projectId/epics', epicController.create);

export default router;
