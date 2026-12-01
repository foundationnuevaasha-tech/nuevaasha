
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api';
import { Seo } from '../core/seo';
import { Icon } from '../ui/icon';
import { PageHero } from '../ui/page-hero';
import { SampleBadge } from '../ui/section';

@Component({
  selector: 'app-partners-page',
  imports: [PageHero, Icon, SampleBadge, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-hero [crumbs]="[{ label: 'Partners' }]" eyebrow="Partners & Supporters">
      Working together for girls’ education
      <span lead>We are grateful to the organisations and individuals who support our work. Only verified partnerships with approved logos are listed here.</span>
    </app-page-hero>
    <section class="pb-20">
      <div class="mx-auto max-w-7xl space-y-14 px-4 sm:px-6 lg:px-8">
        @for (g of groups(); track g.name) {
          <div>
            <h2 class="font-display text-2xl text-leaf-950">{{ g.name }}</h2>
            <ul class="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              @for (p of g.items; track p.id) {
                <li class="flex flex-col rounded-[2rem] bg-white p-7 ring-1 ring-black/5">
                  <span class="inline-flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl bg-sand font-display text-3xl text-leaf-700">
                    @if (p.logo) {
                      <img [src]="p.logo" [alt]="p.name + ' logo'" width="80" height="80" loading="lazy" class="object-contain" />
                    } @else {
                      {{ p.name.charAt(0) }}
                    }
                  </span>
                  <h3 class="mt-5 flex flex-wrap items-center gap-2 font-display text-2xl text-leaf-950">
                    {{ p.name }}
                    @if (p.sample) {
                      <app-sample-badge />
                    }
                  </h3>
                  <p class="mt-2 flex-1 leading-relaxed text-muted">{{ p.description }}</p>
                  @if (p.website) {
                    <a [href]="p.website" target="_blank" rel="noopener noreferrer" class="mt-5 inline-flex items-center gap-1.5 font-semibold text-violet-600">
                      Visit website <app-icon name="arrow" class="h-4 w-4" />
                    </a>
                  }
                </li>
              }
            </ul>
          </div>
        }
      </div>
    </section>
    <section class="px-4 pb-24 sm:px-6 lg:px-8">
      <div class="mesh-dark mx-auto flex max-w-7xl flex-col justify-between gap-6 rounded-[2.5rem] p-8 text-white sm:p-12 md:flex-row md:items-center">
        <div>
          <h2 class="font-display text-3xl sm:text-4xl">Partner with us</h2>
          <p class="mt-3 max-w-xl text-white/75">Nueva Asha Foundation is 12A and 80G registered. Get in touch to explore a partnership.</p>
        </div>
        <a routerLink="/contact" class="inline-flex shrink-0 items-center gap-2 rounded-full bg-gold-400 px-7 py-4 font-semibold text-leaf-950 hover:bg-gold-300">
          Contact us <app-icon name="arrow" class="h-4 w-4" />
        </a>
      </div>
    </section>
  `,
})
export class PartnersPage {
  private readonly partners = toSignal(inject(Api).partners(), { initialValue: [] });
  protected readonly groups = computed(() => {
    const ps = this.partners();
    return [...new Set(ps.map((p) => p.category))].map((name) => ({ name, items: ps.filter((p) => p.category === name) }));
  });
  constructor() {
    inject(Seo).set({ title: 'Partners & Supporters', description: 'Organisations and supporters working with Nueva Asha Foundation.' });
  }
}
