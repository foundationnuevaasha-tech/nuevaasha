import type { Request, Response } from 'express';
import { getIssues, getPosts, getProjects, getStories } from './cms/queries';

/** /robots.txt and /sitemap.xml (ported from app/robots.ts and app/sitemap.ts). */
const site = () => (process.env['SITE_URL'] ?? 'http://localhost:4000').replace(/\/$/, '');

export function robotsTxt(_req: Request, res: Response) {
  res.type('text/plain').send(
    ['User-Agent: *', 'Allow: /', 'Disallow: /admin', 'Disallow: /newsletter/confirm', 'Disallow: /newsletter/unsubscribe', '', `Sitemap: ${site()}/sitemap.xml`, ''].join('\n'),
  );
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export async function sitemapXml(_req: Request, res: Response) {
  const SITE = site();
  const [projects, posts, stories, issues] = await Promise.all([getProjects(), getPosts(), getStories(), getIssues()]);
  const pages = ['', '/about', '/projects', '/scholarships', '/naf-stars-2026', '/stories', '/blog', '/gallery', '/partners', '/newsletter', '/contact', '/donate', '/privacy-policy', '/refund-policy', '/terms-and-conditions'];
  type Entry = { url: string; lastModified?: string; changeFrequency?: string; priority?: number };
  const entries: Entry[] = [
    ...pages.map((p) => ({ url: `${SITE}${p}`, changeFrequency: 'monthly', priority: p === '' ? 1 : 0.7 })),
    ...projects.map((p) => ({ url: `${SITE}/projects/${p.slug}`, priority: 0.8 })),
    ...posts.map((p) => ({ url: `${SITE}/blog/${p.slug}`, ...(p.undated || !p.publishedAt ? {} : { lastModified: p.publishedAt }) })),
    // Placeholder stories are never listed.
    ...stories.filter((s) => !s.sample).map((s) => ({ url: `${SITE}/stories/${s.slug}` })),
    ...issues.map((i) => ({ url: `${SITE}/newsletter/issues/${i.slug}`, ...(i.publishedAt ? { lastModified: i.publishedAt } : {}) })),
  ];
  const body = entries
    .map(
      (e) =>
        `<url><loc>${esc(e.url)}</loc>${e.lastModified ? `<lastmod>${e.lastModified}</lastmod>` : ''}${e.changeFrequency ? `<changefreq>${e.changeFrequency}</changefreq>` : ''}${e.priority !== undefined ? `<priority>${e.priority}</priority>` : ''}</url>`,
    )
    .join('\n');
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`);
}
