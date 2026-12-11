/** "https://a.com/x" or "a.com" -> "a.com" (bad values are skipped). */
const hostOf = (v: string) => {
  try {
    return new URL(v.includes('://') ? v : `http://${v}`).hostname;
  } catch {
    return '';
  }
};
const list = (v: string | undefined) => (v ?? '').replace(/["']/g, '').split(',').map((s) => hostOf(s.trim())).filter(Boolean);

/**
 * Hostnames this site is served on. Used for Angular's SSRF guard (server-rendering) and to build
 * links in emails. Added automatically: SITE_URL's host, Vercel's domains, and Coolify's domains
 * (COOLIFY_FQDN / COOLIFY_URL). Anything else: ALLOWED_HOSTS=a.com,b.com.
 */
export const allowedHosts = (): string[] => [
  'localhost',
  'nuevaasha.org',
  'www.nuevaasha.org',
  'nuevaasha.vercel.app',
  ...list(process.env['SITE_URL']),
  ...list([process.env['VERCEL_URL'], process.env['VERCEL_BRANCH_URL'], process.env['VERCEL_PROJECT_PRODUCTION_URL']].filter(Boolean).join(',')),
  ...list(process.env['COOLIFY_FQDN']),
  ...list(process.env['COOLIFY_URL']),
  ...list(process.env['ALLOWED_HOSTS']),
];
