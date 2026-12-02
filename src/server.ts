import { AngularNodeAppEngine, createNodeRequestHandler, isMainModule, writeResponseToNodeResponse } from '@angular/ssr/node';
import express from 'express';
import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { apiRouter } from './server/api';
import { robotsTxt, sitemapXml } from './server/seo-files';
import { newsletterPreview } from './server/admin-data';
import cookieParser from 'cookie-parser';

// Next.js loaded .env.local automatically; Express doesn't. Real env vars (production) take precedence.
for (const file of ['.env.local', '.env']) {
  try {
    process.loadEnvFile(file);
  } catch {
    /* file is optional */
  }
}

const browserDistFolder = join(import.meta.dirname, '../browser');
const isDev = process.env['NODE_ENV'] !== 'production';

const app = express();
// Hostnames allowed to be server-rendered (Angular's SSRF guard). Extra hosts: ALLOWED_HOSTS=a.com,b.com
// On Vercel, its own deployment/preview domains (set automatically by Vercel) are allowed too.
const allowedHosts = [
  'localhost',
  'nuevaasha.org',
  'www.nuevaasha.org',
  'nuevaasha.vercel.app',
  ...[process.env['VERCEL_URL'], process.env['VERCEL_BRANCH_URL'], process.env['VERCEL_PROJECT_PRODUCTION_URL']].filter((h): h is string => !!h),
  ...(process.env['ALLOWED_HOSTS'] ?? '').split(',').map((h) => h.trim()).filter(Boolean),
];
const angularApp = new AngularNodeAppEngine({ allowedHosts });

app.disable('x-powered-by');
// Behind one reverse proxy (Hostinger/Nginx) in production, so req.ip is the visitor's address.
app.set('trust proxy', isDev ? false : 1);

/**
 * Security headers (ported from next.config.ts, then tightened).
 * Production: inline scripts run only if they carry this request's random nonce (Angular adds it to
 * its own bootstrap scripts via CSP_NONCE), so an injected <script> is refused by the browser.
 * Development keeps 'unsafe-inline'/'unsafe-eval' because the Vite dev server injects scripts.
 */
const csp = (nonce: string) => [
  "default-src 'self'",
  isDev ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'" : `script-src 'self' 'nonce-${nonce}'`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://res.cloudinary.com",
  "font-src 'self'",
  `connect-src 'self' https://api.cloudinary.com${isDev ? ' ws: wss:' : ''}`,
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  ...(isDev ? [] : ['upgrade-insecure-requests']),
].join('; ');

app.use((req, res, next) => {
  const nonce = randomBytes(16).toString('base64');
  res.locals['nonce'] = nonce;
  res.set({
    'Content-Security-Policy': csp(nonce),
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
    ...(isDev ? {} : { 'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload' }),
  });
  if (req.path.startsWith('/admin')) res.set({ 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-store' });
  next();
});

// Keep every old nuevaasha.org URL working (301) on the new site.
const REDIRECTS: Record<string, string> = {
  '/blog-list': '/blog',
  '/blog1': '/blog/education-for-every-child',
  '/blog2': '/blog/empowering-girls-through-education',
  '/blog3': '/blog/scholarships-opening-doors-to-opportunity',
  '/blog4': '/blog/career-guidance-for-students',
  '/donate-now': '/donate#ways-to-donate',
  '/naf-stars': '/projects/naf-stars',
  '/naf-carrer-guidance': '/projects/career-guidance',
  '/slum-chidren-education': '/projects/slum-children-education',
};
REDIRECTS['/blog/page/1'] = '/blog'; // page 1 of the blog lives at /blog
app.use((req, res, next) => (REDIRECTS[req.path] ? res.redirect(301, REDIRECTS[req.path]) : next()));

app.use('/api', apiRouter());
app.get('/admin/newsletter-preview/:id', cookieParser(), newsletterPreview);
app.get('/robots.txt', robotsTxt);
app.get('/sitemap.xml', (req, res, next) => sitemapXml(req, res).catch(next));

/**
 * Image deterrent: photos load normally inside pages, but opening an image URL directly in the
 * browser (typing/pasting it, "Open image in new tab") gets a 403. Browsers mark those requests with
 * `Sec-Fetch-Dest: document`; <img> loads use `image`. Requests without the header (search/social
 * crawlers, email image proxies) are unaffected. This is a deterrent only: anything shown on screen
 * can still be captured, which is why faces are blurred in the files themselves.
 */
// Images live in ./media/images (NOT public/), so neither the Angular dev server nor the static
// handler below can serve them without passing this check. Override the folder with MEDIA_DIR.
const mediaDir = process.env['MEDIA_DIR'] ?? join(process.cwd(), 'media');
app.use(
  '/images',
  (req, res, next) => {
    const dest = req.get('sec-fetch-dest');
    if (dest === 'document' || dest === 'iframe' || dest === 'embed' || dest === 'object') {
      res.status(403).type('text/plain').set('Cache-Control', 'no-store').send('This image is only available on the Nueva Asha Foundation website.');
      return;
    }
    next();
  },
  express.static(join(mediaDir, 'images'), {
    index: false,
    redirect: false,
    // Photos keep their names when replaced (e.g. after blurring), so browsers re-check hourly.
    setHeaders: (res) => res.setHeader('Cache-Control', 'public, max-age=3600, must-revalidate'),
  }),
);

// Angular's hashed bundles never change, so cache them for a year. Photos and other public files keep
// their names when replaced (e.g. after blurring), so browsers must re-check them hourly.
const HASHED = /-[A-Z0-9]{8}\.(js|css|mjs)$/;
app.use(
  express.static(browserDistFolder, {
    index: false,
    redirect: false,
    setHeaders: (res, filePath) => res.setHeader('Cache-Control', HASHED.test(filePath) ? 'public, max-age=31536000, immutable' : 'public, max-age=3600, must-revalidate'),
  }),
);

app.use((req, res, next) => {
  const nonce = res.locals['nonce'] as string;
  angularApp
    .handle(req, { nonce })
    .then(async (response) => {
      if (!response) return next();
      if (!response.headers.get('content-type')?.includes('text/html')) return writeResponseToNodeResponse(response, res);
      // Angular stamps CSP_NONCE on its bootstrap scripts but not on the build-time event-replay
      // contract script; add the nonce to exactly that script (matched by its fixed id) and nothing else.
      const html = (await response.text()).replace(
        /<script(?![^>]*\bnonce=)([^>]*\bid="ng-event-dispatch-contract")/,
        `<script nonce="${nonce}"$1`,
      );
      const headers = new Headers(response.headers);
      headers.delete('content-length');
      return writeResponseToNodeResponse(new Response(html, { status: response.status, statusText: response.statusText, headers }), res);
    })
    .catch(next);
});

if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = process.env['PORT'] || 4000;
  app.listen(port, (error) => {
    if (error) throw error;
    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

/** Request handler used by the Angular CLI (dev server and build). */
export const reqHandler = createNodeRequestHandler(app);
