import { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';

function readToken(header: string | string[] | undefined): string {
  if (!header || Array.isArray(header)) {
    throw new AppError(401, 'Unauthorized');
  }

  const token = header.trim().replace(/^Bearer\s+/i, '').trim();

  if (!token) {
    throw new AppError(401, 'Unauthorized');
  }

  return token;
}

export const authenticate: RequestHandler = (req, _res, next) => {
  try {
    const decoded = jwt.verify(readToken(req.headers.authorization), env.jwtSecret);

    if (
      typeof decoded === 'string' ||
      typeof decoded.id !== 'number' ||
      (decoded.role !== 'attendee' && decoded.role !== 'organizer')
    ) {
      throw new AppError(401, 'Unauthorized');
    }

    req.user = { id: decoded.id, role: decoded.role };
    next();
  } catch (error) {
    if (error instanceof AppError) {
      next(error);
      return;
    }

    next(new AppError(401, 'Unauthorized'));
  }
};

export const requireOrganizer: RequestHandler = (req, _res, next) => {
  if (req.user?.role !== 'organizer') {
    next(new AppError(403, 'Organizer role required'));
    return;
  }

  next();
};