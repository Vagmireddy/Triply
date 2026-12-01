import { Response, NextFunction } from 'express';
import prisma from '../config/database';
import { success } from '../utils/response';
import { AuthRequest } from '../middleware/auth';

export const getSavedPlaces = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const saved = await prisma.savedPlace.findMany({
      where: { userId: req.userId },
      include: { destination: true, attraction: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json(success(saved));
  } catch (err) { next(err); }
};

export const savePlace = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { destinationId, attractionId } = req.body;
    // Check if already saved
    const existing = await prisma.savedPlace.findFirst({
      where: { userId: req.userId, destinationId, attractionId },
    });
    if (existing) {
      return res.json(success(existing, 'Already saved'));
    }
    const saved = await prisma.savedPlace.create({
      data: { userId: req.userId!, destinationId, attractionId },
      include: { destination: true, attraction: true },
    });
    res.status(201).json(success(saved, 'Place saved'));
  } catch (err) { next(err); }
};

export const removeSavedPlace = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    await prisma.savedPlace.deleteMany({
      where: { id: req.params.id, userId: req.userId },
    });
    res.json(success(null, 'Removed from saved places'));
  } catch (err) { next(err); }
};
