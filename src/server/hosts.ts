/**
 * Hostnames this site is served on. Used for Angular's SSRF guard (server-rendering) and to build
 * links in emails. Extra hosts: ALLOWED_HOSTS=a.com,b.com. Vercel's own domains are added automatically.
 */
export const allowedHosts = (): string[] => [
  'localhost',
  'nuevaasha.org',
  'www.nuevaasha.org',
  'nuevaasha.vercel.app',
  ...[process.env['VERCEL_URL'], process.env['VERCEL_BRANCH_URL'], process.env['VERCEL_PROJECT_PRODUCTION_URL']].filter((h): h is string => !!h),
  ...(process.env['ALLOWED_HOSTS'] ?? '').split(',').map((h) => h.trim()).filter(Boolean),
];
