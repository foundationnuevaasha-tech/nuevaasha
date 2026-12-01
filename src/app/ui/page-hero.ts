import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from './icon';

export type Crumb = { label: string; href?: string };

/**
 * Consistent inner-page header: breadcrumb, eyebrow, title, lead (ported from PageHero.tsx).
 * Title = default projected content; lead = <div lead>; extra content below = <div extra>.
 */
@Component({
  selector: 'app-page-hero',
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <section class="relative overflow-hidden">
      <div class="mesh absolute inset-0" aria-hidden="true"></div>
      <div class="grain absolute inset-0 opacity-60" aria-hidden="true"></div>
      <app-icon name="star" class="twinkle absolute right-[8%] top-10 hidden h-12 w-12 text-gold-400 md:block" />
      <app-icon name="star" class="twinkle absolute right-[16%] top-28 hidden h-6 w-6 text-violet-500 [animation-delay:1.2s] md:block" />
      <div class="relative mx-auto max-w-7xl px-4 pb-14 pt-8 sm:px-6 lg:px-8 lg:pb-20 lg:pt-12">
        <nav aria-label="Breadcrumb">
          <ol class="flex flex-wrap items-center gap-1.5 text-sm text-muted">
            <li><a routerLink="/" class="hover:text-leaf-700">Home</a></li>
            @for (c of crumbs(); track c.label) {
              <li class="flex items-center gap-1.5">
                <span aria-hidden="true">/</span>
                @if (c.href) {
                  <a [routerLink]="c.href" class="hover:text-leaf-700">{{ c.label }}</a>
                } @else {
                  <span aria-current="page" class="font-medium text-leaf-900">{{ c.label }}</span>
                }
              </li>
            }
          </ol>
        </nav>
        @if (eyebrow()) {
          <p class="mt-8 inline-flex items-center gap-2 rounded-full bg-violet-50 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-violet-600 ring-1 ring-violet-100">
            <app-icon name="star" class="h-3 w-3" /> {{ eyebrow() }}
          </p>
        }
        <h1 class="text-balance mt-5 max-w-4xl font-display text-4xl leading-[1.05] tracking-tight text-leaf-950 sm:text-6xl"><ng-content /></h1>
        <div class="mt-6 max-w-2xl text-lg leading-relaxed text-muted empty:hidden"><ng-content select="[lead]" /></div>
        <ng-content select="[extra]" />
      </div>
    </section>
  `,
})
export class PageHero {
  readonly crumbs = input.required<Crumb[]>();
  readonly eyebrow = input<string>();
}
