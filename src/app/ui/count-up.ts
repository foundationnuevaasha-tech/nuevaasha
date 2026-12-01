import { afterNextRender, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, input, signal } from '@angular/core';

/**
 * Counts a stat like "100", "95%", "22+", "65M" or "3,00,000" up from 0 every time it scrolls
 * into view (ported from CountUp.tsx). Non-numeric prefix/suffix is kept as-is. The server
 * renders the final value, so it reads correctly without JavaScript.
 */
@Component({
  selector: 'app-count-up',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'tabular-nums', '[attr.aria-label]': 'value()' },
  template: `<span aria-hidden="true">{{ parts().prefix }}{{ shown() }}{{ parts().suffix }}</span>`,
})
export class CountUp {
  readonly value = input.required<string>();
  readonly duration = input(1800);

  private readonly current = signal<number | null>(null);
  protected readonly parts = computed(() => {
    const m = this.value().match(/^(\D*)([\d,]+(?:\.\d+)?)(.*)$/);
    const numStr = m?.[2] ?? '';
    return {
      ok: !!m,
      prefix: m?.[1] ?? '',
      numStr,
      suffix: m?.[3] ?? '',
      target: Number(numStr.replace(/,/g, '')),
      decimals: numStr.includes('.') ? numStr.split('.')[1].length : 0,
      commas: numStr.includes(','),
    };
  });
  protected readonly shown = computed(() => {
    const p = this.parts();
    if (!p.ok) return this.value();
    const c = this.current();
    if (c === null) return p.numStr;
    return p.commas ? c.toLocaleString('en-IN', { minimumFractionDigits: p.decimals, maximumFractionDigits: p.decimals }) : c.toFixed(p.decimals);
  });

  constructor() {
    const el = inject(ElementRef<HTMLElement>);
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const p = this.parts();
      if (!p.ok || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      this.current.set(0);
      let raf = 0;
      const io = new IntersectionObserver(
        ([e]) => {
          cancelAnimationFrame(raf);
          if (!e?.isIntersecting) return this.current.set(0); // count up again next time
          const start = performance.now();
          const tick = (t: number) => {
            const k = Math.min((t - start) / this.duration(), 1);
            this.current.set(p.target * (1 - Math.pow(1 - k, 3))); // ease-out cubic
            if (k < 1) raf = requestAnimationFrame(tick);
          };
          raf = requestAnimationFrame(tick);
        },
        { threshold: 0 },
      );
      io.observe(el.nativeElement);
      destroyRef.onDestroy(() => {
        io.disconnect();
        cancelAnimationFrame(raf);
      });
    });
  }
}
