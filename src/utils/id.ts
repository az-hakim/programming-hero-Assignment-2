import { AppError } from './AppError';


const MAX_INTEGER_ID = 2147483647;

export function parseId(value: unknown): number {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    throw new AppError(400, 'Invalid id');
  }

  const id = Number(value);

  if (!Number.isInteger(id) || id < 1 || id > MAX_INTEGER_ID) {
    throw new AppError(400, 'Invalid id');
  }

  return id;
}