import { Response, NextFunction } from 'express';
import prisma from '../config/database';
import { success } from '../utils/response';
import { AuthRequest } from '../middleware/auth';
import { NotFoundError, ForbiddenError } from '../utils/errors';

const checkTripOwnership = async (tripId: string, userId: string) => {
  const trip = await prisma.trip.findUnique({ where: { id: tripId } });
  if (!trip) throw new NotFoundError('Trip');
  if (trip.userId !== userId) throw new ForbiddenError();
  return trip;
};

export const getExpenses = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    await checkTripOwnership(req.params.tripId, req.userId!);
    const expenses = await prisma.expense.findMany({
      where: { tripId: req.params.tripId },
      orderBy: { expenseDate: 'asc' },
    });
    // Calculate summary
    const total = expenses.reduce((sum, e) => sum + e.amount, 0);
    const byCategory = expenses.reduce((acc: Record<string, number>, e) => {
      acc[e.category] = (acc[e.category] || 0) + e.amount;
      return acc;
    }, {});
    res.json(success({ expenses, summary: { total, byCategory } }));
  } catch (err) { next(err); }
};

export const addExpense = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    await checkTripOwnership(req.params.tripId, req.userId!);
    const expense = await prisma.expense.create({
      data: {
        tripId: req.params.tripId,
        ...req.body,
        expenseDate: new Date(req.body.expenseDate),
      },
    });
    res.status(201).json(success(expense, 'Expense added'));
  } catch (err) { next(err); }
};

export const updateExpense = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const expense = await prisma.expense.findUnique({ where: { id: req.params.id } });
    if (!expense) throw new NotFoundError('Expense');
    await checkTripOwnership(expense.tripId, req.userId!);
    const updated = await prisma.expense.update({
      where: { id: req.params.id },
      data: { ...req.body, expenseDate: new Date(req.body.expenseDate) },
    });
    res.json(success(updated, 'Expense updated'));
  } catch (err) { next(err); }
};

export const deleteExpense = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const expense = await prisma.expense.findUnique({ where: { id: req.params.id } });
    if (!expense) throw new NotFoundError('Expense');
    await checkTripOwnership(expense.tripId, req.userId!);
    await prisma.expense.delete({ where: { id: req.params.id } });
    res.json(success(null, 'Expense deleted'));
  } catch (err) { next(err); }
};
