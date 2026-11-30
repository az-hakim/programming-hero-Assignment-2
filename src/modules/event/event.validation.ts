import { z } from 'zod';


const eventFields = {
  title: z.string().trim().min(1, 'Title is required'),
  description: z.string().trim().min(1, 'Description is required'),
  category: z.string().trim().min(1, 'Category is required'),
  date: z.string().datetime({ offset: true, message: 'Invalid ISO date-time string' }),
  location: z.string().trim().min(1, 'Location is required'),
  total_seats: z.number().int().positive('Total seats must be at least 1'),
  price: z.number().nonnegative('Price cannot be negative').multipleOf(0.01, 'Price may have at most 2 decimals'),
};

export const createEventSchema = z.object(eventFields);
export type CreateEventInput = z.infer<typeof createEventSchema>;


export const updateEventSchema = z.object(eventFields).partial().refine(
  (value) => Object.keys(value).length > 0,
  { message: 'At least one field is required', path: ['body'] },
);
export type UpdateEventInput = z.infer<typeof updateEventSchema>;


export const eventSearchSchema = z.object({
  search: z.string().trim().optional(),
});
