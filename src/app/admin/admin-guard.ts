import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AdminData } from './admin-data';

/**
 * Every admin page renders behind this guard: no valid session → sign-in. This only decides what
 * the browser shows; the real protection is server-side — every data view and action re-checks
 * the session and permission on each request.
 */
export const adminGuard: CanActivateFn = async () => {
  // inject() only works before the first await, so take both services up front.
  const data = inject(AdminData);
  const router = inject(Router);
  return (await data.loadSession()) ? true : router.parseUrl('/admin/login');
};
