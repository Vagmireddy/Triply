import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../config/database';
import { generateTokens, verifyRefreshToken } from '../utils/jwt';
import { success } from '../utils/response';
import { ConflictError, NotFoundError, UnauthorizedError } from '../utils/errors';

const RESET_SECRET = process.env.JWT_SECRET || 'triply-secret-key';

export const register = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, password } = req.body;
    const email = String(req.body.email).trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) throw new ConflictError('Email already registered');
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { name: String(name).trim(), email, passwordHash },
      select: { id: true, name: true, email: true, preferredCurrency: true, createdAt: true },
    });
    const tokens = generateTokens(user.id);
    res.status(201).json(success({ user, ...tokens }, 'Registration successful'));
  } catch (err) { next(err); }
};

export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({
      where: { email: String(email).trim().toLowerCase() },
      include: { oauthAccounts: { select: { provider: true } } },
    });
    if (!user) throw new UnauthorizedError('Invalid email or password');
    if (!user.passwordHash) {
      const providers = user.oauthAccounts.map(a => a.provider).join(', ') || 'Google, GitHub, or Apple';
      throw new UnauthorizedError(`This account uses ${providers} sign-in. Continue with your connected provider or reset your password.`);
    }
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) throw new UnauthorizedError('Invalid email or password');
    const tokens = generateTokens(user.id);
    const { passwordHash: _, oauthAccounts, ...safeUser } = user;
    res.json(
      success(
        {
          user: { ...safeUser, authProviders: oauthAccounts.map(a => a.provider), hasPassword: true },
          ...tokens,
        },
        'Login successful'
      )
    );
  } catch (err) { next(err); }
};

export const refresh = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) throw new UnauthorizedError('Refresh token is required');
    const payload = verifyRefreshToken(refreshToken);
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, name: true, email: true, preferredCurrency: true },
    });
    if (!user) throw new UnauthorizedError('Invalid refresh token');
    const tokens = generateTokens(user.id);
    res.json(success({ user, ...tokens }, 'Token refreshed'));
  } catch {
    next(new UnauthorizedError('Invalid or expired refresh token'));
  }
};

export const forgotPassword = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const email = String(req.body.email).trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.json(success({ sent: true }, 'If an account matches that email, a reset link has been generated.'));
    }
    const resetToken = jwt.sign({ userId: user.id, purpose: 'reset' }, RESET_SECRET, { expiresIn: '15m' });
    res.json(
      success(
        {
          sent: true,
          demoResetToken: process.env.NODE_ENV !== 'production' ? resetToken : undefined,
        },
        'Password reset instructions sent.'
      )
    );
  } catch (err) { next(err); }
};

export const resetPassword = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { token, password } = req.body;
    const payload = jwt.verify(token, RESET_SECRET) as { userId: string; purpose?: string };
    if (payload.purpose !== 'reset') throw new UnauthorizedError('Invalid reset token');
    const user = await prisma.user.findUnique({ where: { id: payload.userId } });
    if (!user) throw new NotFoundError('User');
    const passwordHash = await bcrypt.hash(password, 12);
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });
    res.json(success(null, 'Password updated successfully'));
  } catch {
    next(new UnauthorizedError('Invalid or expired reset token'));
  }
};

export const logout = (_req: Request, res: Response) => {
  res.json(success(null, 'Logged out successfully'));
};
