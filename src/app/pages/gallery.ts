import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api';
import { Seo } from '../core/seo';
import { GalleryGrid, type GalleryItem } from '../ui/gallery-grid';
import { PageHero } from '../ui/page-hero';

@Component({
  selector: 'app-gallery-page',
  imports: [PageHero, GalleryGrid, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-hero [crumbs]="[{ label: 'Gallery' }]" eyebrow="Gallery">
      Photo gallery
      <span lead>Photographs from our programmes, organised by album. Select any photo to view it larger.</span>
      <nav extra aria-label="Albums" class="mt-8 flex flex-wrap gap-2">
        @for (a of albums(); track a.id) {
          <a [routerLink]="[]" [fragment]="a.slug" class="rounded-full bg-white px-4 py-2 text-sm font-semibold text-leaf-900 ring-1 ring-black/10 hover:ring-leaf-600">
            {{ a.title }} <span class="font-normal text-muted">({{ a.images.length }})</span>
          </a>
        }
      </nav>
    </app-page-hero>
    <div class="space-y-20 pb-24">
      @for (a of albums(); track a.id) {
        <section [id]="a.slug" [attr.aria-labelledby]="a.slug + '-h'" class="mx-auto max-w-7xl scroll-mt-28 px-4 sm:px-6 lg:px-8">
          <p class="text-xs font-bold uppercase tracking-[0.2em] text-violet-600">{{ a.category }}</p>
          <h2 [id]="a.slug + '-h'" class="mt-2 font-display text-3xl text-leaf-950 sm:text-4xl">{{ a.title }}</h2>
          @if (a.description) {
            <p class="mb-8 mt-3 max-w-2xl text-muted">{{ a.description }}</p>
          }
          <app-gallery-grid [items]="a.items" [pageSize]="6" />
        </section>
      }
    </div>
  `,
})
export class GalleryPage {
  private readonly raw = toSignal(inject(Api).gallery(), { initialValue: [] });
  protected readonly albums = computed(() =>
    this.raw()
      .filter((a) => a.images.length > 0)
      .map((a) => ({ ...a, items: a.images.map((i): GalleryItem => ({ id: i.id, src: i.src, alt: i.alt, caption: i.caption, album: a.title })) })),
  );
  constructor() {
    inject(Seo).set({ title: 'Gallery', description: "Photographs from Nueva Asha Foundation's scholarship, education and community programmes." });
  }
}
