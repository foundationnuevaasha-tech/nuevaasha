import { createHash } from 'node:crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import cookieParser from 'cookie-parser';
import { can, PERMISSIONS, type Permission, type Role } from '../shared/rbac';
import * as admin from './actions/admin';
import { adminDataRouter } from './admin-data';
import * as auth from './actions/auth';
import * as site from './actions/site';
import { ForbiddenError, getSession, requirePermission } from './auth/session';
import * as q from './cms/queries';
import { runWithRequest } from './context';
import { rateLimit } from './security/rate-limit';

/**
 * Backend API for the Angular app (replaces the Next.js server actions and route handlers).
 *
 *   POST /api/{site|auth|admin}/:action   body: { fields: { name: value | value[] } }
 *   GET  /api/public/...                  published content only (mirrors cms/queries.ts)
 *   GET  /api/session                     who is signed in (admin UI)
 *   POST /api/admin/cloudinary-sign       signed direct-upload params
 *
 * Every action keeps its original permission check, validation and audit logging.
 */
type Action = (prev: null, fd: FormData) => Promise<unknown>;

// Explicit allowlist: only these functions are reachable over HTTP.
const ACTIONS: Record<string, Record<string, Action>> = {
  site: {
    subscribe: site.subscribe,
    'confirm-subscription': site.confirmSubscription,
    unsubscribe: site.unsubscribe,
    contact: site.submitContact,
    donor: site.submitDonor,
  },
  auth: {
    login: auth.login,
    logout: () => auth.logout(),
    'change-password': auth.changePassword,
    'create-user': auth.createUser,
    'update-user': auth.updateUser,
  },
  admin: {
    'toggle-item': admin.toggleItem,
    'move-item': admin.moveItem,
    'delete-item': admin.deleteItem,
    'save-slide': admin.saveSlide,
    'save-impact-stats': admin.saveImpactStats,
    'save-project': admin.saveProject,
    'save-post': admin.savePost,
    'save-story': admin.saveStory,
    'save-image': admin.saveImage,
    'save-album': admin.saveAlbum,
    'save-partner': admin.savePartner,
    'save-scholarships': admin.saveScholarships,
    'save-campaign': admin.saveCampaign,
    'send-campaign': admin.sendCampaign,
    'save-issue': admin.saveIssue,
    'save-issue-item': admin.saveIssueItem,
    'delete-issue-item': admin.deleteIssueItem,
    'move-issue-item': admin.moveIssueItem,
    'send-issue-test': admin.sendIssueTest,
    'send-issue': admin.sendIssue,
    'set-subscriber-status': admin.setSubscriberStatus,
    'mark-message-read': admin.markMessageRead,
    'register-media': admin.registerMedia,
  },
};

/** JSON body → real FormData, so ported action code (Object.fromEntries(fd), fd.getAll) runs unchanged. */
function toFormData(fields: unknown): FormData {
  const fd = new FormData();
  if (fields && typeof fields === 'object') {
    for (const [k, v] of Object.entries(fields as Record<string, unknown>)) {
      for (const item of Array.isArray(v) ? v : [v]) {
        if (typeof item === 'string') fd.append(k, item);
        else if (typeof item === 'number' || typeof item === 'boolean') fd.append(k, String(item));
      }
    }
  }
  return fd;
}

/**
 * CSRF defence for state-changing calls (Next.js server actions did this automatically):
 * require JSON (cross-site HTML forms can't send it without a CORS preflight, which we never allow)
 * and a same-origin Origin header when the browser sends one. The session cookie is SameSite=Lax too.
 */
function sameOrigin(req: Request, res: Response, next: NextFunction) {
  if (req.method === 'GET' || req.method === 'HEAD') return next();
  if (!req.is('application/json')) return res.status(415).json({ ok: false, message: 'Unsupported content type.' });
  const origin = req.get('origin');
  if (origin) {
    const host = req.get('x-forwarded-host') ?? req.get('host');
    try {
      if (new URL(origin).host !== host) return res.status(403).json({ ok: false, message: 'Cross-site request blocked.' });
    } catch {
      return res.status(403).json({ ok: false, message: 'Cross-site request blocked.' });
    }
  }
  return next();
}

const handle =
  (fn: (req: Request, res: Response) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) =>
    runWithRequest(req, res, () => fn(req, res)).catch(next);

export function apiRouter() {
  const r = express.Router();
  r.use(express.json({ limit: '1mb' }));
  r.use(cookieParser());
  r.use(sameOrigin);
  // API responses are personal or change often: never cache them in shared caches.
  r.use((_req, res, next) => (res.set('Cache-Control', 'no-store'), next()));

  /* ── Public, published content ── */
  r.get('/public/projects', handle(async (_q, res) => res.json(await q.getProjects())));
  r.get('/public/projects/:slug', handle(async (req, res) => sendOr404(res, await q.getProject(String(req.params['slug'])))));
  r.get('/public/posts', handle(async (_q, res) => res.json(await q.getPosts())));
  r.get('/public/posts/:slug', handle(async (req, res) => sendOr404(res, await q.getPost(String(req.params['slug'])))));
  r.get('/public/stories', handle(async (_q, res) => res.json(await q.getStories())));
  r.get('/public/stories/:slug', handle(async (req, res) => sendOr404(res, await q.getStory(String(req.params['slug'])))));
  r.get('/public/issues', handle(async (_q, res) => res.json(await q.getIssues())));
  r.get('/public/issues/:slug', handle(async (req, res) => sendOr404(res, await q.getIssue(String(req.params['slug'])))));
  r.get('/public/slides', handle(async (_q, res) => res.json(await q.getSlides())));
  r.get('/public/gallery', handle(async (_q, res) => res.json(await q.getGallery())));
  r.get('/public/partners', handle(async (_q, res) => res.json(await q.getPartners())));
  r.get('/public/scholarships', handle(async (_q, res) => res.json(await q.getScholarships())));
  r.get('/public/home-sections', handle(async (_q, res) => res.json(await q.getHomeSections())));
  r.get('/public/impact-stats', handle(async (_q, res) => res.json(await q.getImpactStats())));

  /* ── Admin read views (per-page data, per-page permission checks) ── */
  r.use('/admin/data', adminDataRouter());

  /* ── Session (admin UI) ── */
  r.get(
    '/session',
    handle(async (_q, res) => {
      const s = await getSession();
      res.json(s ? { ...s, permissions: permissionsFor(s.role) } : null);
    }),
  );

  /* ── Cloudinary signed upload (stored as-is, no face blurring) ── */
  r.post(
    '/admin/cloudinary-sign',
    handle(async (req, res) => {
      try {
        await requirePermission('media.manage');
      } catch (e) {
        return res.status(403).json({ error: e instanceof ForbiddenError ? e.message : 'Forbidden' });
      }
      if (!(await rateLimit('cloudinary-sign', 60, 10 * 60_000))) return res.status(429).json({ error: 'Too many uploads' });
      const { CLOUDINARY_CLOUD_NAME: cloud, CLOUDINARY_API_KEY: key, CLOUDINARY_API_SECRET: secret } = process.env;
      if (!cloud || !key || !secret) return res.status(503).json({ error: 'Cloudinary is not configured yet (see .env.example).' });

      const timestamp = Math.floor(Date.now() / 1000);
      const params: Record<string, string | number> = { allowed_formats: ALLOWED_FORMATS, folder: FOLDER, timestamp };
      const toSign = Object.keys(params)
        .sort()
        .map((k) => `${k}=${params[k]}`)
        .join('&');
      const signature = createHash('sha1').update(toSign + secret).digest('hex');
      return res.json({ cloudName: cloud, apiKey: key, timestamp, signature, folder: FOLDER, allowedFormats: ALLOWED_FORMATS });
    }),
  );

  /* ── Actions ── */
  r.post(
    '/:group/:action',
    handle(async (req, res) => {
      const fn = ACTIONS[String(req.params['group'])]?.[String(req.params['action'])];
      if (!fn) return res.status(404).json({ ok: false, message: 'Unknown action.' });
      return res.json(await fn(null, toFormData(req.body?.fields)));
    }),
  );

  r.use('/{*rest}', (_req, res) => res.status(404).json({ ok: false, message: 'Not found.' }));
  // Never leak stack traces or internal messages.
  r.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[api] request failed', err);
    // Development only: include the real error so it shows in the browser's Network tab.
    const dbHost = (() => {
      try {
        return new URL(process.env['DATABASE_URL'] ?? '').host;
      } catch {
        return '(DATABASE_URL not set or invalid)';
      }
    })();
    const detail = process.env['NODE_ENV'] !== 'production' && err instanceof Error ? { error: `${err.name}: ${err.message}`, dbHost } : {};
    res.status(500).json({ ok: false, message: 'Something went wrong. Please try again.', ...detail });
  });
  return r;
}

const sendOr404 = (res: Response, v: unknown) => (v ? res.json(v) : res.status(404).json(null));

const permissionsFor = (role: Role) => (Object.keys(PERMISSIONS) as Permission[]).filter((p) => can(role, p));

const ALLOWED_FORMATS = 'jpg,jpeg,png,webp,avif';
const FOLDER = 'nueva-asha';
