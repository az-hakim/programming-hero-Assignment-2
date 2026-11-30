import bcrypt from 'bcrypt';
import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../../config/env';
import { AppError } from '../../utils/AppError';
import * as authRepository from './auth.repository';
import { LoginInput, SignupInput } from './auth.validation';


const SALT_ROUNDS = 10;

.
function isDuplicateEmail(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === '23505';
}


export async function signup(input: SignupInput): Promise<authRepository.PublicUserRow> {
  const existingUser = await authRepository.findUserByEmail(input.email);

  if (existingUser) {
    throw new AppError(409, 'Email already registered');
  }

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

  try {
    return await authRepository.createUser({
      name: input.name,
      email: input.email,
      password: passwordHash,
      role: input.role,
    });
  } catch (error) {

    if (isDuplicateEmail(error)) {
      throw new AppError(409, 'Email already registered');
    }

    throw error;
  }
}


export async function login(input: LoginInput): Promise<{ token: string; user: { id: number; name: string; email: string; role: 'attendee' | 'organizer' } }> {
  const user = await authRepository.findUserByEmail(input.email);
  const passwordMatches = user ? await bcrypt.compare(input.password, user.password) : false;


  if (!user || !passwordMatches) {
    throw new AppError(401, 'Invalid email or password');
  }


  const token = jwt.sign(
    { id: user.id, role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'] },
  );

  return {
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  };
}
