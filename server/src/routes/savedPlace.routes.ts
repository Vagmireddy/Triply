import { Router } from 'express';
import { getSavedPlaces, savePlace, removeSavedPlace } from '../controllers/savedPlace.controller';
import { authenticate } from '../middleware/auth';

const router = Router();
router.use(authenticate);
router.get('/', getSavedPlaces);
router.post('/', savePlace);
router.delete('/:id', removeSavedPlace);
export default router;
