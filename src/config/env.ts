import dotenv from 'dotenv';


dotenv.config();


function requireVariable(name: string): string {
  const value = process.env[name];

  if (!value || value.trim() === '') {
    throw new Error(`Missing required environment variable ${name}. Copy .env.example to .env and fill it in.`);
  }

  return value;
}

const port = Number(requireVariable('PORT'));

if (!Number.isInteger(port) || port <= 0) {
  throw new Error('PORT must be a positive whole number.');
}

lace.
export const env = {
  databaseUrl: requireVariable('DATABASE_URL'),
  jwtSecret: requireVariable('JWT_SECRET'),
  jwtExpiresIn: requireVariable('JWT_EXPIRES_IN'),
  port,
};