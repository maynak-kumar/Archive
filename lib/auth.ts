import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { getDb } from './db';
import bcrypt from 'bcryptjs';

const JWT_SECRET = process.env.JWT_SECRET || 'bond-os-secret-key-2024';
const TOKEN_EXPIRY = '24h';

export interface User {
  id: string;
  company_id: string;
  department_id: string | null;
  email: string;
  name: string;
  role: 'super_admin' | 'manager' | 'employee';
  avatar_url?: string;
}

export interface TokenPayload {
  userId: string;
  email: string;
  role: string;
  companyId: string;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generateToken(payload: TokenPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: TOKEN_EXPIRY });
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as TokenPayload;
  } catch {
    return null;
  }
}

export async function getCurrentUser(): Promise<User | null> {
  const cookieStore = cookies();
  const token = cookieStore.get('auth_token')?.value;
  
  if (!token) return null;
  
  const payload = verifyToken(token);
  if (!payload) return null;
  
  const db = await getDb();
  const result = db.exec(
    `SELECT id, company_id, department_id, email, name, role, avatar_url 
     FROM users WHERE id = ?`,
    [payload.userId]
  );
  
  if (result.length === 0 || result[0].values.length === 0) return null;
  
  const row = result[0].values[0];
  return {
    id: row[0] as string,
    company_id: row[1] as string,
    department_id: row[2] as string | null,
    email: row[3] as string,
    name: row[4] as string,
    role: row[5] as 'super_admin' | 'manager' | 'employee',
    avatar_url: row[6] as string | undefined
  };
}

export function setAuthCookie(token: string): void {
  cookies().set('auth_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24
  });
}

export function removeAuthCookie(): void {
  cookies().delete('auth_token');
}

export async function login(email: string, password: string): Promise<{ user: User; token: string } | null> {
  const db = await getDb();
  const result = db.exec(
    `SELECT id, company_id, department_id, email, password_hash, name, role, avatar_url 
     FROM users WHERE email = ?`,
    [email]
  );
  
  if (result.length === 0 || result[0].values.length === 0) return null;
  
  const row = result[0].values[0];
  const passwordHash = row[4] as string;
  
  const isValid = await verifyPassword(password, passwordHash);
  if (!isValid) return null;
  
  const user: User = {
    id: row[0] as string,
    company_id: row[1] as string,
    department_id: row[2] as string | null,
    email: row[3] as string,
    name: row[5] as string,
    role: row[6] as 'super_admin' | 'manager' | 'employee',
    avatar_url: row[7] as string | undefined
  };
  
  const token = generateToken({
    userId: user.id,
    email: user.email,
    role: user.role,
    companyId: user.company_id
  });
  
  return { user, token };
}
