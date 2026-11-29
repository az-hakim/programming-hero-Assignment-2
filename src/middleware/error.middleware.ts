import { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError } from '../utils/AppError';

export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
};

function isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === '23505';
}

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
      ...(error.errors ? { errors: error.errors } : {}),
    });
    return;
  }

  if (error instanceof SyntaxError && 'status' in error && error.status === 400) {
    res.status(400).json({ success: false, message: 'Validation Error', errors: [{ field: 'body', message: 'Malformed JSON body' }] });
    return;
  }

  if (isUniqueViolation(error)) {
    res.status(409).json({ success: false, message: 'Email already registered' });
    return;
  }

  console.error('Unexpected error:', error);
  res.status(500).json({ success: false, message: 'Internal Server Error' });
};