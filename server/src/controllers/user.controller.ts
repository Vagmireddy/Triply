import { Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import prisma from '../config/database';
import { success } from '../utils/response';
import { AuthRequest } from '../middleware/auth';
import { NotFoundError, ValidationError } from '../utils/errors';

export const getMe = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: {
        id: true, name: true, email: true, profileImage: true,
        preferredCurrency: true, createdAt: true, passwordHash: true,
        preferences: true,
        oauthAccounts: { select: { provider: true, email: true, createdAt: true } },
        _count: { select: { trips: true, savedPlaces: true } },
      },
    });
    if (!user) throw new NotFoundError('User');
    const { passwordHash, oauthAccounts, ...rest } = user;
    res.json(
      success({
        ...rest,
        hasPassword: Boolean(passwordHash),
        authProviders: oauthAccounts.map(a => a.provider),
      })
    );
  } catch (err) { next(err); }
};

export const updateMe = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { name, profileImage, preferredCurrency, currentPassword, newPassword, preferences } = req.body;
    const updateData: Record<string, unknown> = {};
    if (name) updateData.name = name;
    if (profileImage) updateData.profileImage = profileImage;
    if (preferredCurrency) updateData.preferredCurrency = preferredCurrency;

    if (newPassword) {
      const user = await prisma.user.findUnique({ where: { id: req.userId } });
      if (!user) throw new NotFoundError('User');
      if (user.passwordHash) {
        if (!currentPassword) throw new ValidationError('Current password is required');
        const valid = await bcrypt.compare(currentPassword, user.passwordHash);
        if (!valid) throw new ValidationError('Current password is incorrect');
      }
      updateData.passwordHash = await bcrypt.hash(newPassword, 12);
    }

    const user = await prisma.user.update({
      where: { id: req.userId },
      data: updateData,
      select: { id: true, name: true, email: true, profileImage: true, preferredCurrency: true },
    });

    if (preferences) {
      await prisma.travelPreference.upsert({
        where: { userId: req.userId! },
        update: preferences,
        create: { userId: req.userId!, ...preferences },
      });
    }

    res.json(success(user, 'Profile updated'));
  } catch (err) { next(err); }
};
