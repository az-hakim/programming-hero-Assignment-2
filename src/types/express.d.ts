declare global {
  namespace Express {
    interface Request {
      user?: { id: number; role: 'attendee' | 'organizer' };
    }

    interface Locals {
      validatedQuery?: { search?: string };
    }
  }
}

export {};
