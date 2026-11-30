import { withTransaction } from '../../config/db';
import { AppError } from '../../utils/AppError';
import * as eventRepository from './event.repository';
import { CreateEventInput, UpdateEventInput } from './event.validation';

type CurrentUser = { id: number; role: 'attendee' | 'organizer' };
type Organizer = { id: number; name: string; email: string };
type EventDetail = eventRepository.EventRow & { organizer: Organizer };

export async function createEvent(input: CreateEventInput, organizerId: number): Promise<eventRepository.EventRow> {
  return eventRepository.createEvent(input, organizerId);
}

export async function listEvents(search: string | undefined): Promise<eventRepository.EventRow[]> {
  const term = search?.trim() || undefined;
  return eventRepository.findAllEvents(term);
}

export async function getEventById(id: number): Promise<EventDetail> {
  const event = await eventRepository.findEventWithOrganizer(id);

  if (!event) {
    throw new AppError(404, 'Event not found');
  }

  return {
    id: event.id,
    title: event.title,
    description: event.description,
    category: event.category,
    date: event.date,
    location: event.location,
    total_seats: event.total_seats,
    available_seats: event.available_seats,
    price: event.price,
    organizer_id: event.organizer_id,
    organizer: {
      id: event.organizer_id,
      name: event.organizer_name,
      email: event.organizer_email,
    },
    created_at: event.created_at,
    updated_at: event.updated_at,
  };
}


export async function updateEvent(id: number, input: UpdateEventInput, user: CurrentUser): Promise<eventRepository.EventRow> {
  return withTransaction(async (client) => {
    // Locking the row stops two updates from using the same seat count.
    const event = await eventRepository.findEventById(id, client, true);

    if (!event) {
      throw new AppError(404, 'Event not found');
    }

    if (event.organizer_id !== user.id) {
      throw new AppError(403, 'Only the event organizer can update this event');
    }

    const sold = await eventRepository.countConfirmedTickets(id, client);

    if (input.total_seats !== undefined && input.total_seats < sold) {
      throw new AppError(400, 'total_seats cannot be lower than tickets already sold');
    }

    const values: eventRepository.EventUpdateValues = { ...input };

    if (input.total_seats !== undefined) {
      values.available_seats = input.total_seats - sold;
    }

    const updated = await eventRepository.updateEvent(id, values, client);

    if (!updated) {
      throw new AppError(404, 'Event not found');
    }

    return updated;
  });
}

export async function deleteEvent(id: number, user: CurrentUser): Promise<null> {
  await withTransaction(async (client) => {
    const event = await eventRepository.findEventById(id, client, true);

    if (!event) {
      throw new AppError(404, 'Event not found');
    }

    if (event.organizer_id !== user.id) {
      throw new AppError(403, 'Only the event organizer can delete this event');
    }

    const sold = await eventRepository.countConfirmedTickets(id, client);

    if (sold > 0) {
      throw new AppError(400, 'Cannot delete an event that has confirmed bookings');
    }

    await eventRepository.deleteEvent(id, client);
  });

  return null;
}
