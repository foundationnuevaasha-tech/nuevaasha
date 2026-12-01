import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { tap } from 'rxjs';
import { Api } from '../core/api';
import { Seo } from '../core/seo';
import { FitImage } from '../ui/fit-image';
import { Icon } from '../ui/icon';
import { PageHero } from '../ui/page-hero';
import { RichText } from '../ui/rich-text';
import { PageSkeleton, SampleBadge } from '../ui/section';
import { NotFoundPage } from './not-found';

@Component({
  selector: 'app-stories-page',
  imports: [PageHero, FitImage, Icon, SampleBadge, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-hero [crumbs]="[{ label: 'Stories' }]" eyebrow="Stories">
      Stories of Hope
      <span lead>Beneficiary stories, field stories, educational successes and community experiences. Identifiable details are shared only with recorded consent.</span>
    </app-page-hero>
    <section class="pb-24">
      <div class="mx-auto grid max-w-7xl gap-6 px-4 sm:px-6 md:grid-cols-2 lg:grid-cols-3 lg:px-8">
        @for (s of stories(); track s.id) {
          <a [routerLink]="['/stories', s.slug]" class="group flex flex-col overflow-hidden rounded-[2rem] bg-white ring-1 ring-black/5 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-leaf-900/10">
            <div class="relative aspect-[16/10] overflow-hidden">
              <app-fit-image [src]="s.image" alt="" sizes="(min-width:1024px) 33vw, (min-width:768px) 50vw, 100vw" imgClass="transition duration-700 group-hover:scale-105" />
              @if (s.sample) {
                <span class="absolute left-4 top-4"><app-sample-badge /></span>
              }
            </div>
            <div class="flex flex-1 flex-col p-7">
              <p class="text-xs font-bold uppercase tracking-[0.18em] text-violet-600">{{ s.kind }}</p>
              <h2 class="mt-2 font-display text-2xl text-leaf-950">{{ s.title }}</h2>
              <p class="mt-3 flex-1 leading-relaxed text-muted">{{ s.excerpt }}</p>
              <span class="mt-6 inline-flex items-center gap-2 font-semibold text-violet-600">Read story <app-icon name="arrow" class="h-4 w-4 transition group-hover:translate-x-1" /></span>
            </div>
          </a>
        }
      </div>
    </section>
  `,
})
export class StoriesPage {
  protected readonly stories = toSignal(inject(Api).stories(), { initialValue: [] });
  constructor() {
    inject(Seo).set({ title: 'Stories', description: "Beneficiary stories, field stories and community experiences from Nueva Asha Foundation's programmes." });
  }
}

@Component({
  selector: 'app-story-page',
  imports: [FitImage, RichText, SampleBadge, RouterLink, PageSkeleton, NotFoundPage],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (story.isLoading()) {
      <app-page-skeleton />
    } @else if (story.value(); as s) {
      <article>
        <header class="relative overflow-hidden">
          <div class="mesh absolute inset-0" aria-hidden="true"></div>
          <div class="relative mx-auto max-w-3xl px-4 pb-10 pt-8 sm:px-6 lg:pt-12">
            <nav aria-label="Breadcrumb" class="text-sm text-muted">
              <a routerLink="/" class="hover:text-leaf-700">Home</a> <span class="mx-1.5">/</span>
              <a routerLink="/stories" class="hover:text-leaf-700">Stories</a>
            </nav>
            <p class="mt-8 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.2em] text-violet-600">
              {{ s.kind }}
              @if (s.sample) {
                <app-sample-badge />
              }
            </p>
            <h1 class="text-balance mt-3 font-display text-4xl leading-[1.08] tracking-tight text-leaf-950 sm:text-5xl">{{ s.title }}</h1>
            <p class="mt-5 text-lg leading-relaxed text-muted">{{ s.excerpt }}</p>
          </div>
        </header>
        <div class="mx-auto max-w-5xl px-4 sm:px-6">
          <div class="relative aspect-[16/8] overflow-hidden rounded-[2rem] shadow-2xl shadow-leaf-900/15">
            <app-fit-image [src]="s.image" alt="" [priority]="true" sizes="(min-width:1024px) 1024px, 100vw" />
          </div>
        </div>
        <div class="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:py-20">
          <app-rich-text [body]="s.body" />
          @if (s.gallery.length > 0) {
            <div class="mt-12 grid gap-6 sm:grid-cols-2">
              @for (g of s.gallery; track g.src) {
                <figure>
                  <div class="relative aspect-[4/3] overflow-hidden rounded-2xl">
                    <app-fit-image [src]="g.src" [alt]="g.caption" sizes="(min-width:640px) 380px, 100vw" />
                  </div>
                  <figcaption class="mt-2 text-sm text-muted">{{ g.caption }}</figcaption>
                </figure>
              }
            </div>
          }
        </div>
      </article>
    } @else {
      <app-not-found-page />
    }
  `,
})
export class StoryPage {
  readonly slug = input.required<string>();
  private readonly api = inject(Api);
  private readonly seo = inject(Seo);
  protected readonly story = rxResource({
    params: () => this.slug(),
    stream: ({ params }) =>
      this.api.story(params).pipe(
        // Placeholder stories must never be indexed.
        tap((s) => (s ? this.seo.set({ title: s.title, description: s.excerpt, image: s.image, noindex: s.sample }) : this.seo.notFound())),
      ),
  });
}
