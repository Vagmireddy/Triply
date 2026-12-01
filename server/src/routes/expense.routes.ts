import { Router } from 'express';
import { updateExpense, deleteExpense } from '../controllers/expense.controller';
import { authenticate } from '../middleware/auth';

const router = Router();
router.use(authenticate);
router.put('/:id', updateExpense);
router.delete('/:id', deleteExpense);
export default router;
