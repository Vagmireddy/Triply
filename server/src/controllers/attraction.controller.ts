import { Request, Response, NextFunction } from 'express';
import prisma from '../config/database';
import { success } from '../utils/response';
import { NotFoundError } from '../utils/errors';

export const getAttractions = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { destinationId, category } = req.query;
    const where: Record<string, unknown> = {};
    if (destinationId) where.destinationId = destinationId;
    if (category) where.category = category;
    const attractions = await prisma.attraction.findMany({ where });
    res.json(success(attractions));
  } catch (err) { next(err); }
};

export const getAttraction = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const attraction = await prisma.attraction.findUnique({
      where: { id: req.params.id },
      include: { destination: true },
    });
    if (!attraction) throw new NotFoundError('Attraction');
    res.json(success(attraction));
  } catch (err) { next(err); }
};
