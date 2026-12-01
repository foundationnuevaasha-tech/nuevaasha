import { afterNextRender, DestroyRef, Directive, ElementRef, inject, input, signal } from '@angular/core';

/**
 * Fades + lifts content into view once it enters the viewport (ported from Reveal.tsx).
 * Usage: <div appReveal [revealDelay]="150" class="...">. Runs only in the browser.
 */
@Directive({
  selector: '[appReveal]',
  host: {
    class: 'transition-all duration-700 ease-out',
    '[class.translate-y-0]': 'shown()',
    '[class.opacity-100]': 'shown()',
    '[class.translate-y-6]': '!shown()',
    '[class.opacity-0]': '!shown()',
    '[style.transition-delay.ms]': 'revealDelay()',
  },
})
export class Reveal {
  readonly revealDelay = input(0);
  protected readonly shown = signal(false);

  constructor() {
    const el = inject(ElementRef<HTMLElement>);
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (typeof IntersectionObserver === 'undefined') return this.shown.set(true);
      const io = new IntersectionObserver(
        ([e]) => {
          if (e?.isIntersecting) {
            this.shown.set(true);
            io.disconnect();
          }
        },
        { rootMargin: '0px 0px -10% 0px' },
      );
      io.observe(el.nativeElement);
      destroyRef.onDestroy(() => io.disconnect());
    });
  }
}
