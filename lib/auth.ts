import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { AuthUser } from './types';

const JWT_SECRET = process.env.JWT_SECRET || 'sweetheart-family-tree-secret-key-2026';
const COOKIE_NAME = 'family_auth_token';

// Primary Admin Username
export const PRIMARY_ADMIN_USERNAME = 'aniket.linge';

export function signToken(user: AuthUser): string {
  return jwt.sign(user, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token: string): AuthUser | null {
  try {
    return jwt.verify(token, JWT_SECRET) as AuthUser;
  } catch {
    return null;
  }
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return null;
    return verifyToken(token);
  } catch {
    return null;
  }
}

export const AUTH_COOKIE_NAME = COOKIE_NAME;
