import { afterNextRender, ChangeDetectionStrategy, Component, computed, effect, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Slide } from '../../shared/types';
import { FitImage } from './fit-image';
import { Icon } from './icon';

const INTERVAL = 4500; // ms each slide stays on screen

export type SlideView = Pick<Slide, 'id' | 'image' | 'alt' | 'heading' | 'description' | 'ctaLabel' | 'ctaHref'>;

/**
 * Split hero carousel (ported from HeroCarousel.tsx): text on a calm brand panel, the photo framed beside it.
 * All slides share one grid cell, so the hero keeps the height of the tallest slide and nothing jumps.
 * Autoplays continuously and loops; arrow keys and the dots change slides.
 */
@Component({
  selector: 'app-hero-carousel',
  imports: [FitImage, Icon, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block',
    '(keydown.arrowright)': 'go(current() + 1); $event.preventDefault()',
    '(keydown.arrowleft)': 'go(current() - 1); $event.preventDefault()',
  },
  template: `
    <section aria-roledescription="carousel" aria-label="Highlights" class="relative isolate overflow-hidden bg-white text-leaf-950">
      <app-icon name="star" class="pointer-events-none absolute -left-16 bottom-0 h-72 w-72 text-leaf-900/[0.04]" />

      <div [class]="'relative mx-auto grid max-w-7xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 ' + (preview() ? 'py-8' : 'pb-20 pt-6 sm:pt-10 lg:pb-24 lg:pt-14')">
        <!-- Photo — first on mobile, right on desktop -->
        <div class="grid lg:order-2 lg:col-span-7">
          @for (s of slides(); track s.id; let i = $index) {
            <div [attr.aria-hidden]="i !== current()" [class]="'[grid-area:1/1] ' + fade(i === current())">
              <div class="rounded-[2rem] bg-gold-300/40 p-2.5 shadow-xl shadow-leaf-950/10 ring-1 ring-gold-300/60 sm:p-3">
                <div class="relative aspect-[16/10] overflow-hidden rounded-[1.4rem] bg-sand">
                  <!-- Every slide is above the fold, so none loads lazily; only the first gets high priority. -->
                  <!-- Soft colour grade: slight blur, warm tone, gentle contrast. scale hides the blurred edge. -->
                  <app-fit-image [src]="s.image" [alt]="s.alt" [priority]="i === 0" [lazy]="false" sizes="(min-width:1280px) 700px, (min-width:1024px) 56vw, 100vw"
                    imgClass="scale-[1.03] blur-[1.25px] saturate-[1.25] contrast-[1.08] brightness-[1.05] sepia-[0.2]" />
                  <div aria-hidden="true" class="pointer-events-none absolute inset-0 bg-gradient-to-t from-violet-900/30 via-transparent to-gold-300/25 mix-blend-soft-light"></div>
                </div>
              </div>
            </div>
          }
        </div>

        <!-- Text -->
        <div class="lg:order-1 lg:col-span-5">
          <div class="grid">
            @for (s of slides(); track s.id; let i = $index) {
              <div role="group" aria-roledescription="slide" [attr.aria-label]="i + 1 + ' of ' + count()" [attr.aria-hidden]="i !== current()"
                [attr.inert]="i !== current() ? '' : null" [class]="'[grid-area:1/1] ' + fade(i === current())">
                <p class="text-[11px] font-bold uppercase tracking-[0.24em] text-violet-600">{{ count() > 1 ? pad(i + 1) + ' / ' + pad(count()) + ' · ' : '' }}Nueva Asha Foundation</p>
                @if (i === 0 && !preview()) {
                  <h1 class="text-balance mt-4 font-display text-[2.1rem] font-semibold leading-[1.08] tracking-tight sm:text-5xl xl:text-[3.4rem]">{{ s.heading }}</h1>
                } @else {
                  <h2 class="text-balance mt-4 font-display text-[2.1rem] font-semibold leading-[1.08] tracking-tight sm:text-5xl xl:text-[3.4rem]">{{ s.heading }}</h2>
                }
                @if (s.description) {
                  <p class="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">{{ s.description }}</p>
                }
                @if (s.ctaLabel && s.ctaHref) {
                  <div class="mt-8">
                    @if (internal(s.ctaHref)) {
                      <a [routerLink]="s.ctaHref" class="group inline-flex h-12 items-center gap-2.5 rounded-full bg-violet-600 px-7 font-semibold text-white shadow-lg shadow-violet-600/25 transition hover:-translate-y-0.5 hover:bg-violet-700">
                        {{ s.ctaLabel }} <app-icon name="arrow" class="h-4 w-4 transition group-hover:translate-x-0.5" />
                      </a>
                    } @else {
                      <a [href]="s.ctaHref" rel="noopener noreferrer" class="group inline-flex h-12 items-center gap-2.5 rounded-full bg-violet-600 px-7 font-semibold text-white shadow-lg shadow-violet-600/25 transition hover:-translate-y-0.5 hover:bg-violet-700">
                        {{ s.ctaLabel }} <app-icon name="arrow" class="h-4 w-4 transition group-hover:translate-x-0.5" />
                      </a>
                    }
                  </div>
                }
              </div>
            }
          </div>

          @if (count() > 1) {
            <div class="mt-10 flex items-center border-t border-black/10 pt-6">
              <div class="flex items-center" role="group" aria-label="Choose slide">
                @for (s of slides(); track s.id; let i = $index) {
                  <button type="button" (click)="go(i)" [attr.aria-label]="'Go to slide ' + (i + 1) + ': ' + s.heading" [attr.aria-current]="i === current() ? 'true' : null"
                    class="group flex h-11 items-center px-1.5 focus-visible:outline-none">
                    <span class="relative block h-1.5 w-8 overflow-hidden rounded-full bg-leaf-900/15 group-hover:bg-leaf-900/30 group-focus-visible:ring-2 group-focus-visible:ring-leaf-500">
                      @if (i === current()) {
                        <!-- Re-created on every slide change (tracked by tick) so the progress animation restarts. -->
                        @for (k of [tick()]; track k) {
                          <span [class]="'absolute inset-y-0 left-0 rounded-full bg-leaf-600 ' + (playing() ? 'carousel-progress' : 'w-full')"
                            [style.animation-duration]="playing() ? interval + 'ms' : null"></span>
                        }
                      }
                    </span>
                  </button>
                }
              </div>
            </div>
          }
        </div>
      </div>

      <p class="sr-only" [attr.aria-live]="playing() ? 'off' : 'polite'">Slide {{ current() + 1 }} of {{ count() }}: {{ slides()[current()]?.heading }}</p>
    </section>
  `,
})
export class HeroCarousel {
  readonly slides = input.required<SlideView[]>();
  readonly preview = input(false);

  protected readonly interval = INTERVAL;
  protected readonly index = signal(0);
  private readonly ready = signal(false); // autoplay only in the browser
  protected readonly count = computed(() => this.slides().length);
  protected readonly current = computed(() => Math.min(this.index(), Math.max(0, this.count() - 1)));
  // Always autoplays (no pause on hover/focus/reduced-motion); only the admin preview stays still.
  protected readonly playing = computed(() => this.ready() && this.count() > 1 && !this.preview());
  protected readonly tick = computed(() => `${this.current()}-${this.playing()}`);

  constructor() {
    afterNextRender(() => this.ready.set(true));
    effect((onCleanup) => {
      if (!this.playing()) return;
      const next = this.current() + 1;
      const t = setTimeout(() => this.go(next), INTERVAL);
      onCleanup(() => clearTimeout(t));
    });
  }

  protected go(i: number) {
    const n = this.count();
    if (n) this.index.set(((i % n) + n) % n);
  }
  protected pad = (n: number) => String(n).padStart(2, '0');
  protected internal = (href: string) => href.startsWith('/') && !href.startsWith('//');
  protected fade = (on: boolean) => `transition-opacity duration-700 ease-out motion-reduce:transition-none ${on ? 'opacity-100' : 'pointer-events-none opacity-0'}`;
}
