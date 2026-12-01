import type { Request } from 'express';
import { can, type Permission, type Role, ROLES } from '../../shared/rbac';
import { currentRequest } from '../context';
import { readAuth, sha256 } from './store';

/**
 * Server-side sessions. The cookie holds a random 256-bit token; only its SHA-256 hash is stored,
 * so a leaked auth.json can't be used to hijack sessions. Cookie: HttpOnly, SameSite=Lax,
 * Secure in production, 8-hour lifetime. Every admin API call and admin page validates it on the server.
 */
export const SESSION_COOKIE = 'naf_session';
export const SESSION_HOURS = 8;

export type Session = { userId: string; name: string; email: string; role: Role };

export const sessionToken = (req: Request = currentRequest().req): string | undefined => req.cookies?.[SESSION_COOKIE];

export async function getSession(req: Request = currentRequest().req): Promise<Session | null> {
  const token = sessionToken(req);
  if (!token) return null;
  const { users, sessions } = await readAuth();
  const s = sessions.find((x) => x.tokenHash === sha256(token));
  if (!s || Date.parse(s.expiresAt) <= Date.now()) return null;
  const u = users.find((x) => x.id === s.userId);
  if (!u || u.disabled) return null;
  return { userId: u.id, name: u.name, email: u.email, role: u.role };
}

export class ForbiddenError extends Error {}

export async function requirePermission(permission: Permission): Promise<Session> {
  const session = await getSession();
  if (!session) throw new ForbiddenError('Your session has expired. Please sign in again.');
  if (!can(session.role, permission)) {
    throw new ForbiddenError(`Your role (${ROLES[session.role].label}) does not have the “${permission}” permission.`);
  }
  return session;
}

export function setSessionCookie(token: string, expires: Date) {
  currentRequest().res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env['NODE_ENV'] === 'production',
    expires,
    path: '/',
  });
}

export function clearSessionCookie() {
  currentRequest().res.clearCookie(SESSION_COOKIE, { path: '/' });
}
