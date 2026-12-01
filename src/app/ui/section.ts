import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Icon } from './icon';
import { Reveal } from './reveal';

type Tone = 'leaf' | 'gold' | 'violet';
const TONES: Record<Tone, string> = {
  leaf: 'text-leaf-700 bg-leaf-50 ring-leaf-100',
  gold: 'text-gold-300 bg-white/5 ring-white/10',
  violet: 'text-violet-600 bg-violet-50 ring-violet-100',
};

@Component({
  selector: 'app-eyebrow',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <p [class]="'inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em] ring-1 ' + toneClass()">
      <app-icon name="star" class="h-3 w-3" />
      <span class="whitespace-nowrap"><ng-content /></span>
    </p>
  `,
})
export class Eyebrow {
  readonly tone = input<Tone>('leaf');
  protected readonly toneClass = computed(() => TONES[this.tone()]);
}

/** Section heading: eyebrow, title (projected content, may contain styled spans), optional lead. */
@Component({
  selector: 'app-section-head',
  imports: [Eyebrow, Reveal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div appReveal [class]="center() ? 'mx-auto max-w-3xl text-center' : 'max-w-2xl'">
      <app-eyebrow [tone]="tone()">{{ eyebrow() }}</app-eyebrow>
      <h2 [class]="'text-balance mt-5 font-display text-4xl leading-[1.08] tracking-tight sm:text-5xl ' + (dark() ? 'text-white' : 'text-leaf-950')">
        <ng-content />
      </h2>
      @if (lead()) {
        <p [class]="'mt-5 text-lg leading-relaxed ' + (dark() ? 'text-white/70' : 'text-muted')">{{ lead() }}</p>
      }
    </div>
  `,
})
export class SectionHead {
  readonly eyebrow = input.required<string>();
  readonly lead = input<string>();
  readonly tone = input<Tone>('leaf');
  readonly center = input(false);
  readonly dark = input(false);
}

@Component({
  selector: 'app-logo-mark',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `<img src="/images/logo.png" alt="" width="600" height="739" [class]="imgClass()" />`,
})
export class LogoMark {
  readonly imgClass = input('h-8 w-auto');
}

@Component({
  selector: 'app-sample-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <span title="Placeholder content for the prototype review — to be replaced with verified foundation content"
      class="inline-flex items-center rounded-full bg-gold-300 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-leaf-950">Sample</span>
  `,
})
export class SampleBadge {}

/** Lightweight placeholder shown while a detail page's data loads. */
@Component({
  selector: 'app-page-skeleton',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto max-w-5xl animate-pulse px-4 py-12 sm:px-6" aria-busy="true" aria-label="Loading">
      <div class="h-4 w-40 rounded bg-black/5"></div>
      <div class="mt-8 h-12 w-3/4 rounded-xl bg-black/5"></div>
      <div class="mt-4 h-5 w-2/3 rounded bg-black/5"></div>
      <div class="mt-10 aspect-[16/8] rounded-[2rem] bg-black/5"></div>
    </div>
  `,
})
export class PageSkeleton {}
