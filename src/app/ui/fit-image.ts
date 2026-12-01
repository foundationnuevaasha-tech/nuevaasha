import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/**
 * Graphics with text on them (flyers, banners, posters). These are always shown WHOLE so no
 * text is cut off; ordinary photos fill their frame edge to edge instead.
 */
const GRAPHICS = ['/images/naf-stars.jpg', '/images/stars-2026.jpg', '/images/vision-flyer.png', '/images/donate-qr.jpg'];
export const isGraphic = (src: string) => GRAPHICS.includes(src) || /flyer|poster|banner/i.test(src);

/**
 * Image inside a fixed frame (ported from FitImage.tsx). The parent must be `relative`, sized
 * (e.g. an aspect-ratio box) and `overflow-hidden`.
 * - Photos: fill the frame (`object-cover`), centred.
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
      [class]="'absolute inset-0 h-full w-full ' + (mode() === 'contain' ? 'object-contain ' : 'object-cover ') + imgClass()" />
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

  protected readonly mode = computed(() => this.fit() ?? (isGraphic(this.src()) ? 'contain' : 'cover'));
  protected readonly loading = computed(() => (this.priority() || !this.lazy() ? 'eager' : 'lazy'));
}
