import { Response, NextFunction } from 'express';
import prisma from '../config/database';
import { success, paginated } from '../utils/response';
import { NotFoundError, ForbiddenError } from '../utils/errors';
import { AuthRequest } from '../middleware/auth';

export const getTrips = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { status, page = '1', limit = '20' } = req.query;
    const pageNum = Math.max(1, parseInt(page as string) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit as string) || 20));
    const skip = (pageNum - 1) * limitNum;
    const where: Record<string, unknown> = { userId: req.userId };
    if (status && status !== 'ALL') where.status = status;

    const [trips, total] = await Promise.all([
      prisma.trip.findMany({
        where,
        skip,
        take: limitNum,
        include: {
          destination: { select: { name: true, country: true, imageUrl: true, latitude: true, longitude: true } },
          _count: { select: { itineraryDays: true, expenses: true } },
        },
        orderBy: { startDate: 'asc' },
      }),
      prisma.trip.count({ where }),
    ]);
    res.json(paginated(trips, total, pageNum, limitNum));
  } catch (err) { next(err); }
};

export const createTrip = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { startDate, endDate, ...rest } = req.body;
    const start = new Date(startDate);
    const end = new Date(endDate);

    const trip = await prisma.trip.create({
      data: {
        ...rest,
        userId: req.userId!,
        startDate: start,
        endDate: end,
        status: 'UPCOMING',
      },
      include: { destination: true },
    });

    // Auto-create itinerary days
    const days = [];
    const current = new Date(start);
    let dayNum = 1;
    while (current <= end && dayNum <= 60) {
      days.push({
        tripId: trip.id,
        date: new Date(current),
        dayNumber: dayNum,
        title: `Day ${dayNum} – ${trip.destination.name}`,
      });
      current.setDate(current.getDate() + 1);
      dayNum++;
    }
    if (days.length > 0) {
      await prisma.itineraryDay.createMany({ data: days });
    }

    await prisma.notification.create({
      data: {
        userId: req.userId!,
        title: `Trip created: ${trip.name}`,
        message: `Your trip to ${trip.destination.name} is ready. Start customising your day-wise itinerary!`,
        type: 'TRIP_REMINDER',
      },
    });

    res.status(201).json(success(trip, 'Trip created successfully'));
  } catch (err) { next(err); }
};

export const getTrip = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const trip = await prisma.trip.findUnique({
      where: { id: req.params.id },
      include: {
        destination: { include: { attractions: true } },
        itineraryDays: {
          include: { activities: { include: { attraction: true }, orderBy: { orderIndex: 'asc' } } },
          orderBy: { dayNumber: 'asc' },
        },
        expenses: { orderBy: { expenseDate: 'asc' } },
      },
    });
    if (!trip) throw new NotFoundError('Trip');
    if (trip.userId !== req.userId) throw new ForbiddenError();
    res.json(success(trip));
  } catch (err) { next(err); }
};

export const updateTrip = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const trip = await prisma.trip.findUnique({ where: { id: req.params.id } });
    if (!trip) throw new NotFoundError('Trip');
    if (trip.userId !== req.userId) throw new ForbiddenError();
    const { startDate, endDate, ...rest } = req.body;
    const updated = await prisma.trip.update({
      where: { id: req.params.id },
      data: {
        ...rest,
        ...(startDate ? { startDate: new Date(startDate) } : {}),
        ...(endDate ? { endDate: new Date(endDate) } : {}),
      },
      include: { destination: true },
    });
    res.json(success(updated, 'Trip updated'));
  } catch (err) { next(err); }
};

export const duplicateTrip = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const original = await prisma.trip.findUnique({
      where: { id: req.params.id },
      include: {
        itineraryDays: {
          include: { activities: true },
          orderBy: { dayNumber: 'asc' },
        },
      },
    });
    if (!original) throw new NotFoundError('Trip');
    if (original.userId !== req.userId) throw new ForbiddenError();

    const copy = await prisma.trip.create({
      data: {
        userId: req.userId!,
        name: `${original.name} (Copy)`,
        destinationId: original.destinationId,
        startLocation: original.startLocation,
        startDate: original.startDate,
        endDate: original.endDate,
        travellerCount: original.travellerCount,
        travelType: original.travelType,
        travelStyle: original.travelStyle,
        transportation: original.transportation,
        accommodation: original.accommodation,
        totalBudget: original.totalBudget,
        currency: original.currency,
        status: 'DRAFT',
        notes: original.notes,
      },
      include: { destination: { select: { name: true, country: true, imageUrl: true } } },
    });

    for (const day of original.itineraryDays) {
      await prisma.itineraryDay.create({
        data: {
          tripId: copy.id,
          date: day.date,
          dayNumber: day.dayNumber,
          title: day.title,
          activities: {
            create: day.activities.map(act => ({
              attractionId: act.attractionId,
              title: act.title,
              description: act.description,
              startTime: act.startTime,
              endTime: act.endTime,
              estimatedCost: act.estimatedCost,
              orderIndex: act.orderIndex,
              notes: act.notes,
              activityType: act.activityType,
            })),
          },
        },
      });
    }

    res.status(201).json(success(copy, 'Trip duplicated'));
  } catch (err) { next(err); }
};

export const deleteTrip = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const trip = await prisma.trip.findUnique({ where: { id: req.params.id } });
    if (!trip) throw new NotFoundError('Trip');
    if (trip.userId !== req.userId) throw new ForbiddenError();
    await prisma.trip.delete({ where: { id: req.params.id } });
    res.json(success(null, 'Trip deleted'));
  } catch (err) { next(err); }
};
