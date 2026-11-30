import { pool, Queryable } from '../../config/db';


export interface EventRow {
  id: number;
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  total_seats: number;
  available_seats: number;
  price: string;
  organizer_id: number;
  created_at: Date;
  updated_at: Date;
}


export interface EventWithOrganizerRow extends EventRow {
  organizer_name: string;
  organizer_email: string;
}

export interface NewEvent {
  title: string;
  description: string;
  category: string;
  date: string;
  location: string;
  total_seats: number;
  price: number;
}


const UPDATABLE_COLUMNS = [
  'title',
  'description',
  'category',
  'date',
  'location',
  'total_seats',
  'available_seats',
  'price',
] as const;

type UpdatableColumn = (typeof UPDATABLE_COLUMNS)[number];

export interface EventUpdateValues {
  title?: string;
  description?: string;
  category?: string;
  date?: string;
  location?: string;
  total_seats?: number;
  available_seats?: number;
  price?: number;
}


export async function createEvent(event: NewEvent, organizerId: number, client: Queryable = pool): Promise<EventRow> {
  const result = await client.query<EventRow>(
    `INSERT INTO events
       (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING id, title, description, category, date, location, total_seats,
               available_seats, price, organizer_id, created_at, updated_at`,
    [event.title, event.description, event.category, event.date, event.location, event.total_seats, event.price, organizerId],
  );

  return result.rows[0];
}


export async function findAllEvents(search: string | undefined, client: Queryable = pool): Promise<EventRow[]> {
  const pattern = search ? `%${search}%` : null;
  const result = await client.query<EventRow>(
    `SELECT id, title, description, category, date, location, total_seats,
            available_seats, price, organizer_id, created_at, updated_at
     FROM events
     WHERE ($1::text IS NULL OR title ILIKE $1 OR description ILIKE $1)
     ORDER BY created_at DESC, id DESC`,
    [pattern],
  );

  return result.rows;
}


export async function findEventById(id: number, client: Queryable = pool, lock = false): Promise<EventRow | null> {
  const lockClause = lock ? 'FOR UPDATE' : '';
  const result = await client.query<EventRow>(
    `SELECT id, title, description, category, date, location, total_seats,
            available_seats, price, organizer_id, created_at, updated_at
     FROM events WHERE id = $1 ${lockClause}`,
    [id],
  );

  return result.rows[0] ?? null;
}


export async function findEventWithOrganizer(id: number, client: Queryable = pool): Promise<EventWithOrganizerRow | null> {
  const result = await client.query<EventWithOrganizerRow>(
    `SELECT e.id, e.title, e.description, e.category, e.date, e.location,
            e.total_seats, e.available_seats, e.price, e.organizer_id,
            e.created_at, e.updated_at,
            u.name AS organizer_name, u.email AS organizer_email
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1`,
    [id],
  );

  return result.rows[0] ?? null;
}


export async function updateEvent(
  id: number,
  values: EventUpdateValues,
  client: Queryable = pool,
): Promise<EventRow | null> {
  const columns: UpdatableColumn[] = [];
  const parameters: unknown[] = [];

  for (const column of UPDATABLE_COLUMNS) {
    const value = values[column];

    if (value === undefined) {
      continue;
    }

    columns.push(column);
    parameters.push(value);
  }

  const assignments = columns.map((column, index) => `${column} = $${index + 1}`);
  parameters.push(id);

  const result = await client.query<EventRow>(
    `UPDATE events SET ${assignments.join(', ')}, updated_at = NOW()
     WHERE id = $${parameters.length}
     RETURNING id, title, description, category, date, location, total_seats,
               available_seats, price, organizer_id, created_at, updated_at`,
    parameters,
  );

  return result.rows[0] ?? null;
}


export async function countConfirmedTickets(eventId: number, client: Queryable = pool): Promise<number> {
  const result = await client.query<{ sold: number }>(
    `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
     FROM bookings WHERE event_id = $1 AND status = 'confirmed'`,
    [eventId],
  );

  return result.rows[0].sold;
}


export async function deleteEvent(id: number, client: Queryable = pool): Promise<boolean> {
  const result = await client.query<{ id: number }>('DELETE FROM events WHERE id = $1 RETURNING id', [id]);
  return result.rowCount === 1;
}
