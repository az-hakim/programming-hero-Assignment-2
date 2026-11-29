import { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';

// Accepts "Bearer <token>" and a bare "<token>" in the Authorization header.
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

// Verifies the JWT and attaches its { id, role } payload to req.user.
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
    // Any bad token (expired, malformed or wrong signature) is the same 401.
    if (error instanceof AppError) {
      next(error);
      return;
    }

    next(new AppError(401, 'Unauthorized'));
  }
};

// Allows only organizers through; used where no resource ownership is involved.
export const requireOrganizer: RequestHandler = (req, _res, next) => {
  if (req.user?.role !== 'organizer') {
    next(new AppError(403, 'Organizer role required'));
    return;
  }

  next();
};