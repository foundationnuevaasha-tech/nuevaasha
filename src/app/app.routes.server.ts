import { RenderMode, ServerRoute } from '@angular/ssr';

/**
 * Public pages are rendered on the server for every request (not prerendered), so CMS edits
 * appear immediately and search engines get full HTML. The admin dashboard is private and
 * session-based, so it renders in the browser only.
 */
export const serverRoutes: ServerRoute[] = [
  { path: 'admin', renderMode: RenderMode.Client },
  { path: 'admin/**', renderMode: RenderMode.Client },
  { path: '**', renderMode: RenderMode.Server },
];
