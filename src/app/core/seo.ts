import { DOCUMENT } from '@angular/common';
import { inject, Injectable, RESPONSE_INIT } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

export const SITE_NAME = 'Nueva Asha Foundation';
export const DEFAULT_TITLE = 'Nueva Asha Foundation — Creating Opportunities, Building Lives';
/** "19 November 2026" in Indian time (same as the Next.js site). */
export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });

export const DEFAULT_DESCRIPTION =
  'Nueva Asha means New Hope. A Section 8 not-for-profit in Patna, Bihar, empowering girls and communities through education, life skills, protection, and inclusive development.';

/** Route `title` → "<title> | Nueva Asha Foundation" (same template as the Next.js metadata). */
@Injectable()
export class SiteTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  override updateTitle(snapshot: RouterStateSnapshot) {
    const t = this.buildTitle(snapshot);
    this.title.setTitle(t ? (t.includes(SITE_NAME) ? t : `${t} | ${SITE_NAME}`) : DEFAULT_TITLE);
  }
}

/** Per-page title, description and social-share image; also sets the HTTP status during SSR. */
@Injectable({ providedIn: 'root' })
export class Seo {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly response = inject(RESPONSE_INIT, { optional: true });

  private readonly doc = inject(DOCUMENT);

  /**
   * `noindex`: keep this page out of search results (e.g. placeholder stories).
   * `jsonLd`: page-specific structured data (e.g. BlogPosting); replaced on every call.
   */
  set(opts: { title?: string; description?: string; image?: string; type?: 'website' | 'article'; noindex?: boolean; jsonLd?: object }) {
    if (opts.noindex) this.meta.updateTag({ name: 'robots', content: 'noindex, follow' });
    else this.meta.removeTag("name='robots'");
    this.doc.getElementById('page-jsonld')?.remove();
    if (opts.jsonLd) {
      const s = this.doc.createElement('script');
      s.type = 'application/ld+json';
      s.id = 'page-jsonld';
      s.textContent = JSON.stringify(opts.jsonLd).replace(/</g, '\\u003c');
      this.doc.head.appendChild(s);
    }
    if (opts.title) this.title.setTitle(opts.title.includes(SITE_NAME) ? opts.title : `${opts.title} | ${SITE_NAME}`);
    const description = opts.description || DEFAULT_DESCRIPTION;
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:title', content: opts.title ?? DEFAULT_TITLE });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:type', content: opts.type ?? 'website' });
    if (opts.image) this.meta.updateTag({ property: 'og:image', content: opts.image });
  }

  /** Server-rendered 404 for missing content (Next.js notFound()). */
  notFound() {
    if (this.response) this.response.status = 404;
    this.title.setTitle(`Page not found | ${SITE_NAME}`);
    this.meta.updateTag({ name: 'robots', content: 'noindex' });
  }
}
