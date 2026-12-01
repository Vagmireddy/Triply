import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errors';
import { error } from '../utils/response';

export const errorHandler = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json(error(err.message, err.statusCode));
  }

  // Prisma unique constraint
  if ((err as { code?: string }).code === 'P2002') {
    return res.status(409).json(error('A record with this value already exists', 409));
  }

  // Prisma not found
  if ((err as { code?: string }).code === 'P2025') {
    return res.status(404).json(error('Record not found', 404));
  }

  console.error('Unhandled error:', err);
  return res.status(500).json(error('Internal server error'));
};
