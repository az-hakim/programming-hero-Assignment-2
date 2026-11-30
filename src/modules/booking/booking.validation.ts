import { z } from 'zod';


export const createBookingSchema = z.object({
  event_id: z.number().int().positive('Event id must be a positive integer'),
  tickets_booked: z.number().int().min(1, 'Must be at least 1'),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
