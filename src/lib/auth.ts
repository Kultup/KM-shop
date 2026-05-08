import { cookies } from 'next/headers';
import prisma from './prisma';
import crypto from 'crypto';

const JWT_SECRET = process.env.NEXTAUTH_SECRET || 'dev-secret-key-for-dreamland-shop';

export type SessionUser = {
  id: number;
  username: string;
  email: string;
  isAdmin: boolean;
  city: string | null;
  institution: string | null;
  avatarUrl?: string | null;
};

/**
 * Просте кодування JWT (для уникнення залучення важких залежностей типу jose/jsonwebtoken)
 */
function signToken(payload: SessionUser): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  
  const hmac = crypto.createHmac('sha256', JWT_SECRET);
  hmac.update(`${header}.${body}`);
  const signature = hmac.digest('base64url');
  
  return `${header}.${body}.${signature}`;
}

/**
 * Декодування та верифікація JWT
 */
function verifyToken(token: string): SessionUser | null {
  try {
    const [header, body, signature] = token.split('.');
    if (!header || !body || !signature) return null;

    const hmac = crypto.createHmac('sha256', JWT_SECRET);
    hmac.update(`${header}.${body}`);
    const expectedSignature = hmac.digest('base64url');

    if (signature !== expectedSignature) return null;

    return JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as SessionUser;
  } catch (e) {
    return null;
  }
}

/**
 * Створити сесію користувача у куках
 */
export function setSession(user: SessionUser) {
  const token = signToken(user);
  cookies().set('dreamland_session', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7, // 1 тиждень
    path: '/',
  });
}

/**
 * Отримати поточного авторизованого користувача (Server-side)
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const token = cookies().get('dreamland_session')?.value;
  if (!token) return null;

  const session = verifyToken(token);
  if (!session) return null;

  // Перевіримо у БД, чи користувач не заблокований
  try {
    const user = await prisma.user.findUnique({
      where: { id: session.id },
      select: { isBlocked: true }
    });
    if (!user || user.isBlocked) {
      // Якщо користувача заблокували, видаляємо сесію
      cookies().delete('dreamland_session');
      return null;
    }
  } catch (e) {
    console.error('Помилка перевірки блокування користувача:', e);
  }

  return session;
}

/**
 * Отримати поточного авторизованого користувача для API маршрутів
 */
export function getSessionUserFromCookieString(cookieString: string | null): SessionUser | null {
  if (!cookieString) return null;
  
  // Парсимо куки вручну
  const sessionCookie = cookieString
    .split(';')
    .find((c) => c.trim().startsWith('dreamland_session='));
    
  if (!sessionCookie) return null;
  const token = sessionCookie.split('=')[1];
  if (!token) return null;
  
  return verifyToken(token);
}

/**
 * Вийти із системи (видалити куку сесії)
 */
export function destroySession() {
  cookies().delete('dreamland_session');
}
