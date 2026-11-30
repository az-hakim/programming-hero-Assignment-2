# Assignment 2

## Tech stack

- **Runtime:** Node.js LTS (22.x or 24.x)
- **Language:** TypeScript with `strict: true`
- **Framework:** Express 5.x
- **Database:** Neon PostgreSQL through the native `pg` `Pool` (no ORM), with parameterized SQL only
- **Validation:** Zod + a small custom middleware
- **Auth:** bcrypt (10 rounds) and `jsonwebtoken`
- **Config:** `dotenv`

Architecture: `route → controller → service → repository → PostgreSQL`. Only repositories contain SQL.

## Live deployment

`[Live Link](https://eventhive-api-pi.vercel.app/)`

## Interview video

`TODO: add your video link`

The two interview questions and the recording/link are the student's own work.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a PostgreSQL database (local, or hosted on Neon/Supabase/Aiven). Create the tables:

   ```bash
   psql "$DATABASE_URL" -f schema.sql
   ```

   On a hosted provider you can also paste `schema.sql` into the SQL editor.

3. Copy the example environment file and fill in your values:

   ```bash
   cp .env.example .env
   ```

   | Variable | Meaning | Example |
   |---|---|---|
   | `DATABASE_URL` | PostgreSQL connection string | `postgresql://user:password@localhost:5432/eventhive` |
   | `JWT_SECRET` | Long random signing secret | `a-long-random-string` |
   | `JWT_EXPIRES_IN` | Token lifetime | `7d` |
   | `PORT` | Server port | `3000` |

   For hosted databases that require TLS, add `?sslmode=require` to `DATABASE_URL` (use `&` if it already has query parameters). `src/config/db.ts` enables SSL when that text is present.

4. Start development mode:

   ```bash
   npm run dev
   ```

5. Build and run production mode:

   ```bash
   npm run build
   npm start
   ```

All endpoints are prefixed with `/api/v1`. The base URL below assumes `PORT=3000`.

Protected endpoints accept either header form:

```http
Authorization: Bearer <JWT_TOKEN>
Authorization: <JWT_TOKEN>
```

## Response format

Success:

```json
{ "success": true, "message": "Operation description", "data": {} }
```

Validation error:

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```

Business-rule errors use a clear `message` and no `errors` array. Unknown errors return `500` with `{"success":false,"message":"Internal Server Error"}`.

Status codes: `200` GET/PATCH/DELETE success, `201` create success, `400` validation/invalid input, `401` bad token, `403` forbidden, `404` not found, `409` conflict, `500` unexpected failure.

## Validation rules used

| Field | Rule |
|---|---|
| `name`, `title`, `description`, `category`, `location` | Non-empty string (trimmed) |
| `email` | Valid email, trimmed and lowercased |
| `password` | String, at least 6 characters |
| `role` | Optional, `attendee` or `organizer`; defaults to `attendee` |
| `date` | Valid ISO date-time string, e.g. `2026-12-10T10:00:00.000Z` |
| `total_seats` | Integer greater than 0 |
| `price` | Number ≥ 0 with at most 2 decimals |
| `event_id` | Positive integer |
| `tickets_booked` | Integer ≥ 1 |

Unknown extra body keys are ignored. Ids in the URL must be positive integers no larger than `2147483647`.

---

## 1. Sign up

**POST** `/api/v1/auth/signup` · Public · No headers required.

Body:

```json
{ "name": "Sarah Connor", "email": "sarah@eventhive.com", "password": "securePassword123", "role": "organizer" }
```

`role` is optional and defaults to `attendee`.

Success `201`:

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```

The password hash is never returned. Errors: `400` validation, `409` email already registered.

## 2. Log in

**POST** `/api/v1/auth/login` · Public · No headers required.

Body:

```json
{ "email": "sarah@eventhive.com", "password": "securePassword123" }
```

Success `200`:

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": { "id": 1, "name": "Sarah Connor", "email": "sarah@eventhive.com", "role": "organizer" }
  }
}
```

Errors: `400` validation, `401` invalid email or password. Both failures use the exact same message: `Invalid email or password`.

## 3. Create event

**POST** `/api/v1/events` · Organizer only · `Authorization` header required.

Body:

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

`organizer_id` is taken from the JWT, never from the body. `available_seats` starts equal to `total_seats`.

Success `201`:

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

Errors: `401` missing/invalid token, `403` not an organizer, `400` validation.

## 4. List events (with optional search)

**GET** `/api/v1/events` or **GET** `/api/v1/events?search=TypeScript` · Public · No headers required.

`search` is optional, case-insensitive, and matches part of `title` or `description`. Results are ordered by `created_at` newest first, with `id` as tie-breaker.

Success `200`:

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  ]
}
```

No matches returns `200` with `"data": []`. Errors: none beyond `400` for a malformed query value.

## 5. Get one event

**GET** `/api/v1/events/:id` · Public · No headers required.

Success `200`: same keys as endpoint 3 plus `organizer` immediately after `organizer_id`:

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": { "id": 1, "name": "Sarah Connor", "email": "sarah@eventhive.com" },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

Errors: `400` invalid id, `404` event not found.

## 6. Update event

**PATCH** `/api/v1/events/:id` · Owning organizer · `Authorization` header required.

At least one of these fields is required: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`. Only supplied fields change.

Body:

```json
{ "title": "TypeScript Masterclass", "total_seats": 60 }
```

If `total_seats` is supplied, `available_seats` becomes `new total_seats − confirmed tickets sold`. If the result is negative, the request is rejected. If `total_seats` is not supplied, `available_seats` is unchanged. Price changes apply only to future bookings.

Success `200`: event object with the same keys as endpoint 3 (no `organizer` object) and `message` `Event updated successfully`.

Errors: `401` bad token, `400` invalid id/validation/empty body/total below sold, `404` event not found, `403` not the owner. Existence is checked before ownership.

## 7. Delete event

**DELETE** `/api/v1/events/:id` · Owning organizer · `Authorization` header required.

An event with any confirmed booking cannot be deleted. Cancelled bookings are removed with the event through `ON DELETE CASCADE`.

Success `200`:

```json
{ "success": true, "message": "Event deleted successfully", "data": null }
```

Errors: `400` invalid id or `Cannot delete an event that has confirmed bookings`, `401` bad token, `404` event not found, `403` not the owner.

## 8. Book tickets

**POST** `/api/v1/bookings` · Any authenticated user · `Authorization` header required.

Body:

```json
{ "event_id": 1, "tickets_booked": 2 }
```

The total is calculated by PostgreSQL as `tickets_booked × event.price` using `NUMERIC`, and seats are reserved atomically.

Success `201`:

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

Errors: `401` bad token, `400` validation, `404` event not found, `403` organizer booking their own event, `400` `Cannot book an event that has already passed`, `400` `Insufficient available seats for this event`.

## 9. Get my bookings

**GET** `/api/v1/bookings` · Any authenticated user · `Authorization` header required.

Returns only the signed-in user's bookings, newest first (`created_at DESC, id DESC`).

Success `200`:

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": { "id": 1, "title": "TypeScript Masterclass", "date": "2026-12-10T10:00:00.000Z", "location": "Dhaka Tech Hub" },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```

An empty history returns `200` with `"data": []`. Errors: `401` bad token.

## 10. Cancel booking

**PATCH** `/api/v1/bookings/:id/cancel` · Booking owner (attendee or organizer) · `Authorization` header required.

Sets `status` to `cancelled`, refreshes `updated_at`, and returns the reserved seats to the event.

Success `200`:

```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T12:00:00.000Z"
  }
}
```

Errors: `401` bad token, `400` invalid id, `404` booking not found, `403` booking belongs to another user, `409` already cancelled, `400` event already passed.

---

