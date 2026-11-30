import { withTransaction } from '../../config/db';
import { AppError } from '../../utils/AppError';
import * as eventRepository from '../event/event.repository';
import * as bookingRepository from './booking.repository';
import { CreateBookingInput } from './booking.validation';

type CurrentUser = { id: number; role: 'attendee' | 'organizer' };
type EventInBooking = { id: number; title: string; date: Date; location: string };

export interface BookingListItem {
  id: number;
  event: EventInBooking;
  tickets_booked: number;
  total_price: string;
  status: 'confirmed' | 'cancelled';
  created_at: Date;
}


export async function bookTickets(input: CreateBookingInput, user: CurrentUser): Promise<bookingRepository.BookingRow> {
  return withTransaction(async (client) => {
    const event = await eventRepository.findEventById(input.event_id, client);

    if (!event) {
      throw new AppError(404, 'Event not found');
    }

    if (event.organizer_id === user.id) {
      throw new AppError(403, 'Organizers cannot book their own events');
    }

    if (event.date < new Date()) {
      throw new AppError(400, 'Cannot book an event that has already passed');
    }

    const reserved = await bookingRepository.reserveSeats(input.event_id, input.tickets_booked, client);

    if (!reserved) {
      throw new AppError(400, 'Insufficient available seats for this event');
    }

    return bookingRepository.createBooking(input.event_id, user.id, input.tickets_booked, client);
  });
}


export async function getUserBookings(userId: number): Promise<BookingListItem[]> {
  const bookings = await bookingRepository.findBookingsByUser(userId);

  return bookings.map((booking) => ({
    id: booking.id,
    event: {
      id: booking.event_id,
      title: booking.event_title,
      date: booking.event_date,
      location: booking.event_location,
    },
    tickets_booked: booking.tickets_booked,
    total_price: booking.total_price,
    status: booking.status,
    created_at: booking.created_at,
  }));
}


export async function cancelBooking(id: number, user: CurrentUser): Promise<bookingRepository.BookingRow> {
  return withTransaction(async (client) => {
    const booking = await bookingRepository.findBookingForCancel(id, client, true);

    if (!booking) {
      throw new AppError(404, 'Booking not found');
    }

    if (booking.attendee_id !== user.id) {
      throw new AppError(403, 'You can only cancel your own bookings');
    }

    if (booking.status === 'cancelled') {
      throw new AppError(409, 'Booking is already cancelled');
    }

    if (booking.event_date < new Date()) {
      throw new AppError(400, 'Cannot cancel a booking after the event has passed');
    }

    const cancelled = await bookingRepository.cancelBooking(id, client);
    await bookingRepository.addSeatsBack(booking.event_id, booking.tickets_booked, client);
    return cancelled;
  });
}
