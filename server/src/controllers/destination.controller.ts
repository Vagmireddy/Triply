import { Request, Response, NextFunction } from 'express';
import prisma from '../config/database';
import { success, paginated } from '../utils/response';
import { NotFoundError, ValidationError } from '../utils/errors';
import { getDestinationWeather } from '../services/externalApi.service';
import {
  searchGlobalDestinations,
  getRecommendedPlacesForDestination,
  resolveAccuratePhotoForPlace,
  RecommendedPlace,
} from '../services/globalPlaces.service';

export const getDestinations = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const {
      page = '1',
      limit = '12',
      category,
      q,
      minBudget,
      maxBudget,
      sort = 'name',
    } = req.query;
    const pageNum = Math.max(1, parseInt(page as string) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit as string) || 12));
    const skip = (pageNum - 1) * limitNum;

    const where: Record<string, unknown> = {};
    if (category && category !== 'All') {
      where.category = category;
    }
    if (minBudget || maxBudget) {
      where.estimatedDailyBudget = {
        ...(minBudget ? { gte: parseFloat(minBudget as string) } : {}),
        ...(maxBudget ? { lte: parseFloat(maxBudget as string) } : {}),
      };
    }
    if (q) {
      where.OR = [
        { name: { contains: q as string, mode: 'insensitive' } },
        { country: { contains: q as string, mode: 'insensitive' } },
        { region: { contains: q as string, mode: 'insensitive' } },
        { description: { contains: q as string, mode: 'insensitive' } },
        { attractions: { some: { name: { contains: q as string, mode: 'insensitive' } } } },
      ];
    }

    const orderBy =
      sort === 'budget_asc'
        ? { estimatedDailyBudget: 'asc' as const }
        : sort === 'budget_desc'
          ? { estimatedDailyBudget: 'desc' as const }
          : sort === 'popular'
            ? { trips: { _count: 'desc' as const } }
            : { name: 'asc' as const };

    const [destinations, total] = await Promise.all([
      prisma.destination.findMany({
        where,
        skip,
        take: limitNum,
        include: { _count: { select: { attractions: true, trips: true } } },
        orderBy,
      }),
      prisma.destination.count({ where }),
    ]);
    res.json(paginated(destinations, total, pageNum, limitNum));
  } catch (err) { next(err); }
};

export const getDestination = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const destination = await prisma.destination.findUnique({
      where: { id: req.params.id },
      include: {
        attractions: true,
        _count: { select: { trips: true } },
      },
    });
    if (!destination) throw new NotFoundError('Destination');

    const [weather, similarDestinations] = await Promise.all([
      getDestinationWeather(destination.latitude, destination.longitude, destination.name),
      prisma.destination.findMany({
        where: {
          category: destination.category,
          id: { not: destination.id },
        },
        take: 3,
      }),
    ]);

    res.json(success({ ...destination, weather, similarDestinations }));
  } catch (err) { next(err); }
};

export const searchDestinations = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { q = '' } = req.query;
    const query = (q as string).trim();
    const destinations = await prisma.destination.findMany({
      where: query
        ? {
            OR: [
              { name: { contains: query, mode: 'insensitive' } },
              { country: { contains: query, mode: 'insensitive' } },
              { region: { contains: query, mode: 'insensitive' } },
              { attractions: { some: { name: { contains: query, mode: 'insensitive' } } } },
            ],
          }
        : {},
      take: 10,
    });
    res.json(success(destinations));
  } catch (err) { next(err); }
};

export const searchGlobal = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = String(req.query.q || '').trim();
    if (!query || query.length < 2) {
      return res.json(success({ local: [], global: [] }));
    }

    const [local, globalCandidates] = await Promise.all([
      prisma.destination.findMany({
        where: {
          OR: [
            { name: { contains: query, mode: 'insensitive' } },
            { country: { contains: query, mode: 'insensitive' } },
            { region: { contains: query, mode: 'insensitive' } },
          ],
        },
        include: { _count: { select: { attractions: true, trips: true } } },
        take: 12,
      }),
      searchGlobalDestinations(query),
    ]);

    const existingKeys = new Set(
      local.map(d => `${d.name.toLowerCase()}|${d.country.toLowerCase()}`)
    );

    const global = globalCandidates.filter(
      g => !existingKeys.has(`${g.name.toLowerCase()}|${g.country.toLowerCase()}`)
    );

    res.json(success({ local, global }));
  } catch (err) { next(err); }
};

export const resolveDestination = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const {
      name,
      country,
      region,
      description,
      imageUrl,
      category,
      estimatedDailyBudget,
      latitude,
      longitude,
      bestTimeToVisit,
    } = req.body;

    if (!name || !country || latitude === undefined || longitude === undefined) {
      throw new ValidationError('name, country, latitude, and longitude are required');
    }

    const existing = await prisma.destination.findFirst({
      where: {
        name: { equals: String(name).trim(), mode: 'insensitive' },
        country: { equals: String(country).trim(), mode: 'insensitive' },
      },
      include: { attractions: true, _count: { select: { trips: true } } },
    });

    if (existing) {
      return res.json(success(existing));
    }

    const lat = Number(latitude);
    const lon = Number(longitude);

    // Fetch live recommended places so the newly imported destination already has attractions
    const recs = await getRecommendedPlacesForDestination(String(name), lat, lon);

    const created = await prisma.destination.create({
      data: {
        name: String(name).trim(),
        country: String(country).trim(),
        region: String(region || country).trim(),
        description:
          String(description || '').trim() ||
          `Discover ${name}, ${country} — iconic landmarks, vibrant culture and unforgettable experiences.`,
        imageUrl:
          String(imageUrl || '').trim() ||
          'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?w=1200&q=80',
        category: String(category || 'City breaks'),
        estimatedDailyBudget: Number(estimatedDailyBudget) || 120,
        latitude: lat,
        longitude: lon,
        bestTimeToVisit: String(bestTimeToVisit || 'Year-round'),
        attractions: {
          create: recs.slice(0, 8).map(r => ({
            name: r.name,
            category: r.category,
            description: r.description,
            imageUrl: r.photoUrl,
            latitude: r.latitude,
            longitude: r.longitude,
            estimatedCost: r.estimatedCost,
          })),
        },
      },
      include: { attractions: true, _count: { select: { trips: true } } },
    });

    res.status(201).json(success(created));
  } catch (err) { next(err); }
};

export const getDestinationRecommendations = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const destination = await prisma.destination.findUnique({
      where: { id: req.params.id },
      include: { attractions: true },
    });
    if (!destination) throw new NotFoundError('Destination');

    const liveRecs = await getRecommendedPlacesForDestination(
      destination.name,
      destination.latitude,
      destination.longitude
    );

    const liveByName = new Map(liveRecs.map(r => [r.name.toLowerCase(), r]));

    const dbRecs: RecommendedPlace[] = await Promise.all(
      destination.attractions.map(async (a, idx) => {
        const key = a.name.toLowerCase();
        const liveMatch =
          liveByName.get(key) ||
          liveRecs.find(r => r.name.toLowerCase().includes(key) || key.includes(r.name.toLowerCase()));

        const staleUnsplash =
          !a.imageUrl ||
          a.imageUrl.includes('photo-1590080875852-9b22a0931d89') ||
          a.imageUrl.includes('photo-1570168007204-dfb528c6958f') ||
          a.imageUrl.includes('photo-1587474260584-136574528ed5') ||
          a.imageUrl.includes('photo-1582719478250-c89cae4dc85b') ||
          a.imageUrl.includes('photo-1555400082-897c7be0e8bd') ||
          a.imageUrl.includes('photo-1558618666-fcd25c85cd64');

        const photoUrl =
          liveMatch?.photoUrl ||
          (staleUnsplash
            ? await resolveAccuratePhotoForPlace(a.name, destination.name, a.category)
            : a.imageUrl);

        const searchUri = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${a.name}, ${destination.name}`)}`;

        return {
          id: a.id,
          name: a.name,
          category: a.category,
          section: liveMatch?.section || 'attraction',
          description: liveMatch?.description || a.description,
          reviewSummary: liveMatch?.reviewSummary,
          photoUrl,
          rating: liveMatch?.rating || Number((4.6 + (idx % 4) * 0.1).toFixed(1)),
          ratingCount: liveMatch?.ratingCount,
          estimatedCost: a.estimatedCost,
          duration: liveMatch?.duration || '1.5–2 hrs',
          latitude: a.latitude,
          longitude: a.longitude,
          address: liveMatch?.address,
          googleMapsUri: liveMatch?.googleMapsUri || searchUri,
          googleReviewsUri: liveMatch?.googleReviewsUri || searchUri,
          googlePhotosUri: liveMatch?.googlePhotosUri || searchUri,
          source: 'db',
        };
      })
    );

    const seen = new Set(dbRecs.map(r => r.name.toLowerCase()));
    const merged = [...dbRecs];
    for (const r of liveRecs) {
      if (!seen.has(r.name.toLowerCase())) {
        seen.add(r.name.toLowerCase());
        merged.push(r);
      }
    }

    res.json(success(merged.slice(0, 45)));
  } catch (err) { next(err); }
};
