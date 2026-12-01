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

export const getItinerary = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    await checkTripOwnership(req.params.tripId, req.userId!);
    const days = await prisma.itineraryDay.findMany({
      where: { tripId: req.params.tripId },
      include: {
        activities: {
          include: { attraction: true },
          orderBy: { orderIndex: 'asc' },
        },
      },
      orderBy: { dayNumber: 'asc' },
    });
    res.json(success(days));
  } catch (err) { next(err); }
};

export const addDay = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    await checkTripOwnership(req.params.tripId, req.userId!);
    const existingDays = await prisma.itineraryDay.findMany({
      where: { tripId: req.params.tripId },
      orderBy: { dayNumber: 'desc' },
      take: 1,
    });
    const lastDay = existingDays[0];
    const nextDayNumber = lastDay ? lastDay.dayNumber + 1 : 1;
    const nextDate = lastDay ? new Date(lastDay.date) : new Date();
    if (lastDay) nextDate.setDate(nextDate.getDate() + 1);

    const day = await prisma.itineraryDay.create({
      data: {
        tripId: req.params.tripId,
        dayNumber: nextDayNumber,
        date: nextDate,
        title: req.body?.title || `Day ${nextDayNumber}`,
      },
      include: { activities: true },
    });
    res.status(201).json(success(day, 'Itinerary day added'));
  } catch (err) { next(err); }
};

export const deleteDay = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const day = await prisma.itineraryDay.findUnique({ where: { id: req.params.id } });
    if (!day) throw new NotFoundError('Itinerary day');
    await checkTripOwnership(day.tripId, req.userId!);
    await prisma.itineraryDay.delete({ where: { id: req.params.id } });
    res.json(success(null, 'Day deleted'));
  } catch (err) { next(err); }
};

export const addActivity = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const day = await prisma.itineraryDay.findUnique({ where: { id: req.params.dayId } });
    if (!day) throw new NotFoundError('Itinerary day');
    await checkTripOwnership(day.tripId, req.userId!);
    const activity = await prisma.itineraryActivity.create({
      data: { itineraryDayId: req.params.dayId, ...req.body },
      include: { attraction: true },
    });
    res.status(201).json(success(activity, 'Activity added'));
  } catch (err) { next(err); }
};

export const updateActivity = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const activity = await prisma.itineraryActivity.findUnique({
      where: { id: req.params.id },
      include: { itineraryDay: true },
    });
    if (!activity) throw new NotFoundError('Activity');
    await checkTripOwnership(activity.itineraryDay.tripId, req.userId!);
    const updated = await prisma.itineraryActivity.update({
      where: { id: req.params.id },
      data: req.body,
      include: { attraction: true },
    });
    res.json(success(updated, 'Activity updated'));
  } catch (err) { next(err); }
};

export const deleteActivity = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const activity = await prisma.itineraryActivity.findUnique({
      where: { id: req.params.id },
      include: { itineraryDay: true },
    });
    if (!activity) throw new NotFoundError('Activity');
    await checkTripOwnership(activity.itineraryDay.tripId, req.userId!);
    await prisma.itineraryActivity.delete({ where: { id: req.params.id } });
    res.json(success(null, 'Activity deleted'));
  } catch (err) { next(err); }
};

export const updateDay = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const day = await prisma.itineraryDay.findUnique({ where: { id: req.params.id } });
    if (!day) throw new NotFoundError('Itinerary day');
    await checkTripOwnership(day.tripId, req.userId!);
    const updated = await prisma.itineraryDay.update({
      where: { id: req.params.id },
      data: req.body,
    });
    res.json(success(updated, 'Day updated'));
  } catch (err) { next(err); }
};

export const reorderActivities = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { activities } = req.body as { activities: { id: string; orderIndex: number }[] };
    const ids = activities.map(a => a.id);
    const records = await prisma.itineraryActivity.findMany({
      where: { id: { in: ids } },
      include: { itineraryDay: { include: { trip: { select: { userId: true } } } } },
    });
    for (const r of records) {
      if (r.itineraryDay.trip.userId !== req.userId) {
        throw new ForbiddenError();
      }
    }

    await Promise.all(
      activities.map(a =>
        prisma.itineraryActivity.update({
          where: { id: a.id },
          data: { orderIndex: a.orderIndex },
        })
      )
    );
    res.json(success(null, 'Activities reordered'));
  } catch (err) { next(err); }
};
