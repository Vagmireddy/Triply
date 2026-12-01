import { Router } from 'express';
import {
  getDestinations,
  getDestination,
  searchDestinations,
  searchGlobal,
  resolveDestination,
  getDestinationRecommendations,
} from '../controllers/destination.controller';

const router = Router();
router.get('/', getDestinations);
router.get('/search', searchDestinations);
router.get('/search-global', searchGlobal);
router.post('/resolve', resolveDestination);
router.get('/:id/recommendations', getDestinationRecommendations);
router.get('/:id', getDestination);
export default router;
