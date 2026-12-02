import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/**
 * Graphics with text on them (flyers, banners, posters). These are always shown WHOLE so no
 * text is cut off; ordinary photos fill their frame edge to edge instead.
 */
const GRAPHICS = ['/images/naf-stars.jpg', '/images/stars-2026.jpg', '/images/vision-flyer.png', '/images/donate-qr.jpg'];
export const isGraphic = (src: string) => GRAPHICS.includes(src) || /flyer|poster|banner/i.test(src);

/**
 * House photo look (same as the homepage slideshow): soft blur, warm tone, richer colour, gentle contrast.
 * The slight scale hides the blurred edge. Applied to photos only, never to posters/flyers (their text must stay sharp).
 */
export const PHOTO_FILTER = 'blur-[1.25px] saturate-[1.25] contrast-[1.08] brightness-[1.05] sepia-[0.2]';
export const PHOTO_GRADE = 'scale-[1.03] ' + PHOTO_FILTER;
/** Soft violet-to-gold light laid over graded photos. */
export const PHOTO_OVERLAY = 'pointer-events-none absolute inset-0 bg-gradient-to-t from-violet-900/30 via-transparent to-gold-300/25 mix-blend-soft-light';

/**
 * Image inside a fixed frame (ported from FitImage.tsx). The parent must be `relative`, sized
 * (e.g. an aspect-ratio box) and `overflow-hidden`.
 * - Photos: fill the frame (`object-cover`), centred, with the house colour grade (PHOTO_GRADE + overlay).
 * - Posters/flyers: shown whole (`object-contain`) with a soft blurred copy filling the spare space.
 *   Both layers use the same URL, so the image downloads once.
 * `priority` = the main above-the-fold image: load eagerly at high fetch priority.
 */
@Component({
  selector: 'app-fit-image',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (mode() === 'contain') {
      <img [src]="src()" alt="" aria-hidden="true" [attr.loading]="loading()" [attr.fetchpriority]="priority() ? 'high' : null" decoding="async"
        class="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-2xl saturate-125" />
    }
    <img [src]="src()" [alt]="alt()" [attr.sizes]="sizes()" [attr.loading]="loading()" [attr.fetchpriority]="priority() ? 'high' : null" decoding="async"
      [class]="'absolute inset-0 h-full w-full ' + (mode() === 'contain' ? 'object-contain ' : 'object-cover ' + grade) + ' ' + imgClass()" />
    @if (mode() === 'cover') {
      <div aria-hidden="true" [class]="overlay"></div>
    }
  `,
})
export class FitImage {
  readonly src = input.required<string>();
  readonly alt = input.required<string>();
  readonly sizes = input<string>('100vw');
  readonly priority = input(false);
  readonly lazy = input(true);
  readonly fit = input<'cover' | 'contain' | undefined>(undefined);
  readonly imgClass = input('');

  protected readonly grade = PHOTO_GRADE;
  protected readonly overlay = PHOTO_OVERLAY;
  protected readonly mode = computed(() => this.fit() ?? (isGraphic(this.src()) ? 'contain' : 'cover'));
  protected readonly loading = computed(() => (this.priority() || !this.lazy() ? 'eager' : 'lazy'));
}
