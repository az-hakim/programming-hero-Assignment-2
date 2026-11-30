import { pool, Queryable } from '../../config/db';


export interface UserRow {
  id: number;
  name: string;
  email: string;
  password: string;
  role: 'attendee' | 'organizer';
  created_at: Date;
  updated_at: Date;
}

export type PublicUserRow = Omit<UserRow, 'password'>;

export interface NewUser {
  name: string;
  email: string;
  password: string;
  role: 'attendee' | 'organizer';
}
.
export async function findUserByEmail(email: string, client: Queryable = pool): Promise<UserRow | null> {
  const result = await client.query<UserRow>(
    'SELECT id, name, email, password, role, created_at, updated_at FROM users WHERE email = $1',
    [email],
  );

  return result.rows[0] ?? null;
}

export async function createUser(user: NewUser, client: Queryable = pool): Promise<PublicUserRow> {
  const result = await client.query<PublicUserRow>(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [user.name, user.email, user.password, user.role],
  );

  return result.rows[0];
}
