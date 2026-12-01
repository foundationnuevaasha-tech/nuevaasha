import { AsyncLocalStorage } from 'node:async_hooks';
import type { Request, Response } from 'express';

/**
 * The Express request/response for the API call being handled. Lets ported server code call
 * `requirePermission(...)` / `rateLimit(...)` without threading `req` through every function,
 * the same way Next.js server actions read `cookies()` / `headers()`.
 */
const store = new AsyncLocalStorage<{ req: Request; res: Response }>();

export const runWithRequest = <T>(req: Request, res: Response, fn: () => Promise<T>) => store.run({ req, res }, fn);

export function currentRequest() {
  const ctx = store.getStore();
  if (!ctx) throw new Error('No request context: call inside runWithRequest()');
  return ctx;
}
