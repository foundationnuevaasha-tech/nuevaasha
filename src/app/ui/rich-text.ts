import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { parseBody } from '../../shared/rich-text';
import { Icon } from './icon';

/**
 * CMS body text → paragraphs / headings / bullet cards (ported from RichText.tsx).
 * Text is rendered with interpolation, never as HTML, so editor input cannot inject scripts.
 */
@Component({
  selector: 'app-rich-text',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6 text-lg leading-[1.8] text-ink/85">
      @for (b of blocks(); track $index; let i = $index) {
        @switch (b.t) {
          @case ('p') {
            <p [class]="dropCap() && i === 0 ? 'first-letter:float-left first-letter:mr-3 first-letter:font-display first-letter:text-6xl first-letter:leading-[0.9] first-letter:text-violet-600' : ''">{{ $any(b).text }}</p>
          }
          @case ('h') {
            <h2 class="flex items-center gap-2 pt-6 font-display text-3xl text-leaf-950"><app-icon name="star" class="h-5 w-5 text-gold-500" /> {{ $any(b).text }}</h2>
          }
          @case ('ul') {
            <ul class="grid gap-3 sm:grid-cols-2">
              @for (li of $any(b).items; track $index) {
                <li class="flex items-start gap-3 rounded-2xl bg-leaf-50 p-4 text-base font-medium text-leaf-900">
                  <app-icon name="check" class="mt-0.5 h-5 w-5 text-leaf-600" /> {{ li }}
                </li>
              }
            </ul>
          }
        }
      }
    </div>
  `,
})
export class RichText {
  readonly body = input.required<string>();
  readonly dropCap = input(false);
  protected readonly blocks = computed(() => parseBody(this.body()));
}
