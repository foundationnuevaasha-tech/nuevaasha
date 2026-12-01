import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Seo } from '../core/seo';
import { Icon } from '../ui/icon';

/** 404 page: used for unknown URLs and for missing projects/posts/stories. Sets HTTP 404 during SSR. */
@Component({
  selector: 'app-not-found-page',
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="relative overflow-hidden">
      <div class="mesh absolute inset-0" aria-hidden="true"></div>
      <div class="relative mx-auto max-w-3xl px-4 py-24 text-center sm:px-6 lg:py-32">
        <app-icon name="star" class="twinkle mx-auto h-12 w-12 text-gold-400" />
        <p class="mt-6 text-xs font-bold uppercase tracking-[0.22em] text-violet-600">Error 404</p>
        <h1 class="mt-3 font-display text-4xl text-leaf-950 sm:text-5xl">We couldn’t find that page</h1>
        <p class="mt-5 text-lg text-muted">It may have moved, or the link may be out of date.</p>
        <div class="mt-8 flex flex-wrap justify-center gap-3">
          <a routerLink="/" class="inline-flex items-center gap-2 rounded-full bg-leaf-700 px-6 py-3.5 font-semibold text-white hover:bg-leaf-900">
            Go to the homepage <app-icon name="arrow" class="h-4 w-4" />
          </a>
          <a routerLink="/contact" class="inline-flex items-center rounded-full bg-white px-6 py-3.5 font-semibold text-leaf-900 ring-1 ring-black/10 hover:ring-leaf-500">Contact us</a>
        </div>
      </div>
    </section>
  `,
})
export class NotFoundPage {
  constructor() {
    inject(Seo).notFound();
  }
}
