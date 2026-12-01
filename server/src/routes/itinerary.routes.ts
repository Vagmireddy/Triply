import { Router } from 'express';
import { addActivity, updateActivity, deleteActivity, updateDay, deleteDay, reorderActivities } from '../controllers/itinerary.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { activitySchema } from '../validators';

const router = Router();
router.use(authenticate);
router.post('/days/:dayId/activities', validate(activitySchema), addActivity);
router.put('/activities/:id', updateActivity);
router.delete('/activities/:id', deleteActivity);
router.put('/days/:id', updateDay);
router.delete('/days/:id', deleteDay);
router.post('/activities/reorder', reorderActivities);
export default router;
