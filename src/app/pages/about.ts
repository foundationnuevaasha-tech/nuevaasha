import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Seo } from '../core/seo';
import { Icon } from '../ui/icon';
import { PageHero } from '../ui/page-hero';
import { SectionHead } from '../ui/section';

/* All text on this page is from nuevaasha.org. Team, objectives and history sections
   are intentionally omitted until the foundation supplies verified information. */
@Component({
  selector: 'app-about-page',
  imports: [PageHero, SectionHead, Icon, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-hero [crumbs]="[{ label: 'About' }]" eyebrow="About us">
      <span class="italic text-violet-600">“Nueva Asha”</span> means New Hope
      <span lead>“Nueva Asha” means New Hope—a promise we make to every girl with the potential to lead. We are a Section 8 not-for-profit organization based in Patna, Bihar, dedicated to empowering girls and communities through education, life skills, protection, and inclusive development.</span>
    </app-page-hero>

    <section class="bg-white py-20 lg:py-28">
      <div class="mx-auto grid max-w-7xl gap-6 px-4 sm:px-6 md:grid-cols-2 lg:px-8">
        <article class="rounded-[2rem] bg-leaf-950 p-8 text-white sm:p-10">
          <h2 class="font-display text-3xl">Our Mission</h2>
          <p class="mt-4 text-lg leading-relaxed text-white/80">
            Nueva Asha Foundation exists to empower girls especially the most marginalized, by facilitating an enabling ecosystem for education, life skills, protection, and entrepreneurship.
          </p>
        </article>
        <article class="rounded-[2rem] bg-gold-300/35 p-8 ring-1 ring-gold-400/60 sm:p-10">
          <h2 class="font-display text-3xl text-gold-700">Our Vision</h2>
          <p class="mt-4 text-lg leading-relaxed text-ink/80">
            A future where every girl and woman in underserved communities has the opportunity, support, and agency to complete her education, pursue dignified livelihoods, and lead transformative change in society.
          </p>
        </article>
      </div>
    </section>

    <section class="py-20 lg:py-28">
      <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <app-section-head eyebrow="Our Work">What we do</app-section-head>
        <div class="mt-12 grid gap-5 md:grid-cols-2">
          @for (a of activities; track a.t; let i = $index) {
            <article class="flex gap-5 rounded-[2rem] bg-white p-7 ring-1 ring-black/5">
              <span class="font-display text-3xl font-semibold text-gold-500">0{{ i + 1 }}</span>
              <div>
                <h3 class="font-display text-2xl text-leaf-950">{{ a.t }}</h3>
                <p class="mt-2 leading-relaxed text-muted">{{ a.d }}</p>
              </div>
            </article>
          }
        </div>
        <a routerLink="/projects" class="mt-10 inline-flex items-center gap-2 font-semibold text-violet-600">See our projects <app-icon name="arrow" class="h-4 w-4" /></a>
      </div>
    </section>

    <section class="bg-white py-20 lg:py-28">
      <div class="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div>
          <app-section-head eyebrow="Organisation" tone="violet">Organisation information</app-section-head>
          <dl class="mt-10 divide-y divide-black/5 rounded-[2rem] bg-cream ring-1 ring-black/5">
            @for (f of facts; track f[0]) {
              <div class="flex flex-col gap-1 p-5 sm:flex-row sm:gap-6">
                <dt class="w-40 shrink-0 text-sm font-bold uppercase tracking-[0.14em] text-muted">{{ f[0] }}</dt>
                <dd class="flex items-start gap-2 font-medium text-leaf-950"><app-icon name="check" class="mt-1 h-4 w-4 text-leaf-600" /> {{ f[1] }}</dd>
              </div>
            }
          </dl>
        </div>
        <div class="relative mx-auto aspect-square w-full max-w-md rounded-[3rem] bg-gradient-to-br from-leaf-50 via-cream to-violet-50 p-12 ring-1 ring-black/5">
          <img src="/images/logo.png" alt="Nueva Asha Foundation logo" width="600" height="739" loading="lazy" class="mx-auto h-full w-auto object-contain" />
        </div>
      </div>
    </section>
  `,
})
export class AboutPage {
  protected readonly activities = [
    { t: 'Higher Education Support for Girls', d: 'Scholarships and tuition aid; mentoring and career guidance; transport and digital access.' },
    { t: 'Women & Community Empowerment', d: 'Health and hygiene; digital literacy and entrepreneurship; rights awareness and vocational skills.' },
    { t: 'Social Welfare & Relief Services', d: 'Support for the elderly and homeless, children in need, the disabled and families in crisis.' },
    { t: 'Startup Incubation & Policy Advocacy', d: 'Support for rural and women-led businesses; research and advocacy for systemic change.' },
  ];
  protected readonly facts = [
    ['Legal form', 'Section 8 not-for-profit organization'],
    ['Tax registration', '12A and 80G registered under the Indian Income Tax Act'],
    ['Based in', 'Patna, Bihar'],
    ['Primary focus', 'Quality Education (SDG 4), with SDG 3, 5 and 8'],
  ];
  constructor() {
    inject(Seo).set({ title: 'About Us', description: 'Nueva Asha means New Hope. A Section 8 not-for-profit, 12A and 80G registered, based in Patna, Bihar.' });
  }
}
