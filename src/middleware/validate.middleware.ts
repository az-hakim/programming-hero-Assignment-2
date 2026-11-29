import { RequestHandler } from 'express';
import { ZodError, ZodType } from 'zod';
import { AppError } from '../utils/AppError';

type FieldError = { field: string; message: string };

function formatIssues(error: ZodError): FieldError[] {
  return error.issues.map((issue) => ({
    field: issue.path.join('.') || 'body',
    message: issue.message,
  }));
}
.
export function validateBody<T>(schema: ZodType<T>): RequestHandler {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      next(new AppError(400, 'Validation Error', formatIssues(result.error)));
      return;
    }

    req.body = result.data;
    next();
  };
}

export function validateQuery<T extends { search?: string }>(schema: ZodType<T>): RequestHandler {
  return (req, res, next) => {
    const result = schema.safeParse(req.query);

    if (!result.success) {
      next(new AppError(400, 'Validation Error', formatIssues(result.error)));
      return;
    }

    res.locals.validatedQuery = result.data;
    next();
  };
}