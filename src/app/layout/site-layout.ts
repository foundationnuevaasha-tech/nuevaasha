import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterOutlet } from '@angular/router';
import { map } from 'rxjs';
import { Api } from '../core/api';
import { contact, type NavProject } from '../core/site';
import { Footer } from './footer';
import { Header } from './header';
import { SocialBar } from './social-bar';

const ORG_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'NGO',
  name: 'Nueva Asha Foundation',
  alternateName: 'NAF',
  description: 'Section 8 not-for-profit in Patna, Bihar, empowering girls and communities through education, life skills, protection, and inclusive development.',
  email: contact.email,
  telephone: '+91-8709124026',
  address: {
    '@type': 'PostalAddress',
    streetAddress: '2nd Floor, Badal Market, Yadav Colony, Digha Ghat',
    addressLocality: 'Patna',
    addressRegion: 'Bihar',
    postalCode: '800011',
    addressCountry: 'IN',
  },
  sameAs: [contact.instagram],
};

/** Public-site shell: header (with projects mega menu), page, footer, floating contact bar. */
@Component({
  selector: 'app-site-layout',
  imports: [RouterOutlet, Header, Footer, SocialBar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <app-header [projects]="projects()" />
    <main id="main" class="flex-1"><router-outlet /></main>
    <app-footer [projects]="projects()" />
    <app-social-bar />
  `,
})
export class SiteLayout {
  private readonly raw = toSignal(
    inject(Api)
      .projects()
      .pipe(map((ps) => ps.map((p): NavProject => ({ href: `/projects/${p.slug}`, name: p.shortName, blurb: p.summary, image: p.image })))),
    { initialValue: [] as NavProject[] },
  );
  protected readonly projects = computed(() => this.raw());

  constructor() {
    // Structured data for search engines (Angular templates can't contain <script>).
    const doc = inject(DOCUMENT);
    if (!doc.getElementById('org-jsonld')) {
      const s = doc.createElement('script');
      s.type = 'application/ld+json';
      s.id = 'org-jsonld';
      s.textContent = JSON.stringify(ORG_JSON_LD).replace(/</g, '\\u003c');
      doc.head.appendChild(s);
    }
  }
}
