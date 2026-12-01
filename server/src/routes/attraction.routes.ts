import { Router } from 'express';
import { getAttractions, getAttraction } from '../controllers/attraction.controller';

const router = Router();
router.get('/', getAttractions);
router.get('/:id', getAttraction);
export default router;
