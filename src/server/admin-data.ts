import express, { type Request, type Response } from 'express';
import { can, type Permission } from '../shared/rbac';
import type { Story } from '../shared/types';
import { getSession, type Session } from './auth/session';
import { readAuth } from './auth/store';
import { getCms } from './cms/store';
import { runWithRequest } from './context';
import { siteUrl } from './email';
import { renderIssueEmail } from './newsletter';

/**
 * Read endpoints for the admin dashboard (GET /api/admin/data/:view).
 *
 * The Next.js admin pages were server components: each read the CMS on the server and only what
 * the page displayed reached the browser. To keep that property, every view returns just the data
 * its page needs, behind the SAME permission check the page used. Secrets never leave the server:
 * no password hashes, no session hashes, no subscriber tokens.
 */
type View = { perm?: Permission; load: (s: Session) => Promise<unknown> };

const CONTENT_ACTIONS = ['create', 'update', 'publish', 'delete', 'upload', 'reorder', 'toggle'];
const ADMIN_ACTIONS = ['login', 'send', 'unsubscribe', 'seed'];

const VIEWS: Record<string, View> = {
  // Any signed-in user (as in Next.js).
  dashboard: {
    load: async () => {
      const cms = await getCms();
      const pub = <T extends { status: string }>(xs: T[]) => xs.filter((x) => x.status === 'published').length;
      return {
        stats: {
          projects: cms.projects.length,
          projectsPublished: pub(cms.projects),
          posts: cms.posts.length,
          postsPublished: pub(cms.posts),
          stories: cms.stories.length,
          storiesSample: cms.stories.filter((s) => s.sample).length,
          images: cms.images.length,
          albums: cms.albums.length,
          slides: cms.slides.length,
          slidesLive: cms.slides.filter((s) => s.enabled && s.status === 'published').length,
          subscribers: cms.subscribers.filter((s) => s.status === 'subscribed').length,
          subscribersPending: cms.subscribers.filter((s) => s.status === 'pending').length,
          messagesNew: cms.messages.filter((m) => m.status === 'new').length,
          messages: cms.messages.length,
        },
        contentActions: cms.audit.filter((a) => CONTENT_ACTIONS.includes(a.action)).slice(0, 8),
        adminActions: cms.audit.filter((a) => ADMIN_ACTIONS.includes(a.action)).slice(0, 8),
      };
    },
  },
  // Website content + media library: non-personal, any signed-in user (as in Next.js).
  content: {
    load: async () => {
      const c = await getCms();
      return {
        slides: c.slides,
        homeSections: c.homeSections,
        impactStats: c.impactStats,
        projects: c.projects,
        posts: c.posts,
        stories: c.stories,
        scholarships: c.scholarships,
        scholarshipPage: c.scholarshipPage,
        partners: c.partners,
        albums: c.albums,
        images: c.images,
        media: c.media,
        cloudinaryConfigured: !!(process.env['CLOUDINARY_CLOUD_NAME'] && process.env['CLOUDINARY_API_KEY'] && process.env['CLOUDINARY_API_SECRET']),
      };
    },
  },
  messages: { perm: 'messages.view', load: async () => ({ messages: (await getCms()).messages }) },
  outbox: {
    perm: 'messages.view',
    load: async () => ({ outbox: (await getCms()).outbox, live: !!(process.env['RESEND_API_KEY'] && process.env['EMAIL_FROM']) }),
  },
  audit: { perm: 'audit.view', load: async () => ({ audit: (await getCms()).audit }) },
  newsletter: {
    perm: 'newsletter.manage',
    load: async () => {
      const c = await getCms();
      return {
        // Tokens confirm/unsubscribe an address, so they never reach the browser.
        subscribers: c.subscribers.map(({ token: _t, ...s }) => s),
        consentEvents: c.consentEvents,
        campaigns: c.campaigns,
        issues: c.issues,
        verified: c.subscribers.filter((s) => s.status === 'subscribed' && s.verifiedAt).length,
      };
    },
  },
  users: {
    perm: 'users.manage',
    load: async () => {
      const now = new Date().toISOString();
      // Display fields only — never password hashes or sessions.
      return {
        users: (await readAuth()).users.map(({ id, name, email, role, disabled, lockedUntil, lastLoginAt }) => ({
          id,
          name,
          email,
          role,
          disabled,
          locked: !!lockedUntil && lockedUntil > now,
          lastLoginAt,
        })),
      };
    },
  },
};

export function adminDataRouter() {
  const r = express.Router();
  r.get('/:view', (req: Request, res: Response, next) =>
    runWithRequest(req, res, async () => {
      const view = VIEWS[String(req.params['view'])];
      if (!view) return res.status(404).json({ message: 'Not found.' });
      const session = await getSession();
      if (!session) return res.status(401).json({ message: 'Your session has expired. Please sign in again.' });
      if (view.perm && !can(session.role, view.perm)) return res.status(403).json({ message: 'The server withheld this data for your role.' });
      return res.json(await view.load(session));
    }).catch(next),
  );
  return r;
}

/** Staff-only preview of a newsletter edition exactly as the email will look (GET /admin/newsletter-preview/:id). */
export function newsletterPreview(req: Request, res: Response, next: express.NextFunction) {
  runWithRequest(req, res, async () => {
    const session = await getSession();
    if (!session || !can(session.role, 'newsletter.manage')) return res.status(404).type('text/plain').send('Not found');
    const cms = await getCms();
    const issue = cms.issues.find((i) => i.id === req.params['id']);
    if (!issue) return res.status(404).type('text/plain').send('Not found');
    const stories = issue.storyIds.map((sid) => cms.stories.find((s) => s.id === sid)).filter((s): s is Story => !!s);
    const { html } = renderIssueEmail(issue, stories, { baseUrl: siteUrl(), unsubscribeUrl: null });
    return res
      .set({
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'private, no-store',
        'X-Robots-Tag': 'noindex',
        // The email contains no scripts; forbid them outright.
        'Content-Security-Policy': "default-src 'none'; img-src * data:; style-src 'unsafe-inline'",
      })
      .send(html);
  }).catch(next);
}
