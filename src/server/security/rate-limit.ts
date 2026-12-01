import { currentRequest } from '../context';

/**
 * Fixed-window, in-memory rate limiter. Adequate for a single Node process (Hostinger VPS);
 * move to PostgreSQL or Redis if the app is ever scaled to several processes.
 * `app.set('trust proxy', ...)` in server.ts decides whether req.ip honours X-Forwarded-For.
 */
const buckets = new Map<string, { count: number; reset: number }>();

export async function clientIp() {
  return currentRequest().req.ip || 'local';
}

export async function rateLimit(scope: string, limit: number, windowMs: number) {
  const key = `${scope}:${await clientIp()}`;
  const t = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < t) {
    buckets.set(key, { count: 1, reset: t + windowMs });
    return true;
  }
  b.count += 1;
  return b.count <= limit;
}
