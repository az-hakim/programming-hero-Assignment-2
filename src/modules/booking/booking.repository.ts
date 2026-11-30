import { pool, Queryable } from '../../config/db';

export interface BookingRow {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string;
  status: 'confirmed' | 'cancelled';
  created_at: Date;
  updated_at: Date;
}

export interface BookingWithEventDateRow extends BookingRow {
  event_date: Date;
}


export interface BookingSummaryRow {
  id: number;
  event_id: number;
  event_title: string;
  event_date: Date;
  event_location: string;
  tickets_booked: number;
  total_price: string;
  status: 'confirmed' | 'cancelled';
  created_at: Date;
}

.
export async function reserveSeats(eventId: number, tickets: number, client: Queryable = pool): Promise<boolean> {
  const result = await client.query<{ id: number }>(
    `UPDATE events
     SET available_seats = available_seats - $1, updated_at = NOW()
     WHERE id = $2 AND available_seats >= $1
     RETURNING id`,
    [tickets, eventId],
  );

  return result.rowCount === 1;
}


export async function createBooking(
  eventId: number,
  attendeeId: number,
  tickets: number,
  client: Queryable = pool,
): Promise<BookingRow> {
  const result = await client.query<BookingRow>(
    `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
     SELECT $1, $2, $3, $3::int * e.price, 'confirmed' FROM events e WHERE e.id = $1
     RETURNING id, event_id, attendee_id, tickets_booked, total_price,
               status, created_at, updated_at`,
    [eventId, attendeeId, tickets],
  );

  return result.rows[0];
}


export async function findBookingsByUser(attendeeId: number, client: Queryable = pool): Promise<BookingSummaryRow[]> {
  const result = await client.query<BookingSummaryRow>(
    `SELECT b.id, e.id AS event_id, e.title AS event_title, e.date AS event_date,
            e.location AS event_location, b.tickets_booked, b.total_price,
            b.status, b.created_at
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC, b.id DESC`,
    [attendeeId],
  );

  return result.rows;
}


export async function findBookingForCancel(
  id: number,
  client: Queryable = pool,
  lock = false,
): Promise<BookingWithEventDateRow | null> {
  const lockClause = lock ? 'FOR UPDATE OF b' : '';
  const result = await client.query<BookingWithEventDateRow>(
    `SELECT b.id, b.event_id, b.attendee_id, b.tickets_booked, b.total_price,
            b.status, b.created_at, b.updated_at, e.date AS event_date
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.id = $1 ${lockClause}`,
    [id],
  );

  return result.rows[0] ?? null;
}

export async function cancelBooking(id: number, client: Queryable = pool): Promise<BookingRow> {
  const result = await client.query<BookingRow>(
    `UPDATE bookings SET status = 'cancelled', updated_at = NOW()
     WHERE id = $1
     RETURNING id, event_id, attendee_id, tickets_booked, total_price,
               status, created_at, updated_at`,
    [id],
  );

  return result.rows[0];
}


export async function addSeatsBack(eventId: number, tickets: number, client: Queryable = pool): Promise<void> {
  await client.query(
    'UPDATE events SET available_seats = available_seats + $1, updated_at = NOW() WHERE id = $2',
    [tickets, eventId],
  );
}
