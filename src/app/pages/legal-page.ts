import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { links } from '../core/site';
import { PageHero } from '../ui/page-hero';

export type LegalBlock = string | { list: string[] };
export type LegalSection = { h?: string; blocks: LegalBlock[] };
export type LegalPageData = { title: string; current: string; effective?: string; intro?: LegalBlock[]; sections: LegalSection[] };

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

const POLICIES = [
  { href: links.privacy, label: 'Privacy Policy' },
  { href: links.refund, label: 'Refund Policy' },
  { href: links.terms, label: 'Terms and Conditions' },
];

/** Privacy / refund / terms layout (ported from LegalPage.tsx). The page data comes from the route (`data.page`). */
@Component({
  selector: 'app-legal-page',
  imports: [RouterLink, PageHero, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-hero [crumbs]="[{ label: page().title }]" eyebrow="Policies">
      {{ page().title }}
      @if (page().effective) {
        <span lead>Effective Date: {{ page().effective }}</span>
      }
    </app-page-hero>

    <div class="mx-auto grid max-w-7xl gap-12 px-4 pb-24 sm:px-6 lg:grid-cols-12 lg:px-8">
      <aside class="lg:col-span-4">
        <div class="space-y-6 lg:sticky lg:top-28">
          <nav aria-label="Policies" class="rounded-[1.5rem] bg-white p-2 ring-1 ring-black/5">
            @for (p of policies; track p.href) {
              <a [routerLink]="p.href" [attr.aria-current]="p.href === page().current ? 'page' : null"
                [class]="'block rounded-xl px-4 py-3 font-semibold transition ' + (p.href === page().current ? 'bg-leaf-950 text-white' : 'text-leaf-950 hover:bg-cream')">{{ p.label }}</a>
            }
          </nav>
          @if (toc().length > 2) {
            <nav aria-label="On this page" class="hidden rounded-[1.5rem] bg-white p-6 ring-1 ring-black/5 lg:block">
              <p class="text-[11px] font-bold uppercase tracking-[0.2em] text-muted">On this page</p>
              <ol class="mt-4 space-y-2 text-sm">
                @for (s of toc(); track s.h) {
                  <li><a [routerLink]="[]" [fragment]="slug(s.h!)" class="text-ink/70 hover:text-violet-600">{{ s.h }}</a></li>
                }
              </ol>
            </nav>
          }
        </div>
      </aside>

      <article class="rounded-[2rem] bg-white p-7 ring-1 ring-black/5 sm:p-12 lg:col-span-8">
        <div class="space-y-5 text-[17px] leading-[1.8] text-ink/85">
          @for (b of page().intro ?? []; track $index) {
            <ng-container *ngTemplateOutlet="block; context: { $implicit: b }" />
          }
          @for (s of page().sections; track $index) {
            <section [attr.id]="s.h ? slug(s.h) : null" class="scroll-mt-28 space-y-4 pt-4">
              @if (s.h) {
                <h2 class="font-display text-2xl text-leaf-950">{{ s.h }}</h2>
              }
              @for (b of s.blocks; track $index) {
                <ng-container *ngTemplateOutlet="block; context: { $implicit: b }" />
              }
            </section>
          }
        </div>
      </article>
    </div>

    <ng-template #block let-b>
      @if (isText(b)) {
        <p>{{ b }}</p>
      } @else {
        <ul class="space-y-2.5">
          @for (li of b.list; track $index) {
            <li class="flex gap-3">
              <span class="mt-[0.7em] h-1.5 w-1.5 shrink-0 rounded-full bg-violet-500" aria-hidden="true"></span>
              <span>{{ li }}</span>
            </li>
          }
        </ul>
      }
    </ng-template>
  `,
})
export class LegalPage {
  /** Bound from route data via withComponentInputBinding(). */
  readonly page = input.required<LegalPageData>();
  protected readonly policies = POLICIES;
  protected readonly toc = computed(() => this.page().sections.filter((s) => s.h));
  protected readonly slug = slug;
  protected isText = (b: LegalBlock): b is string => typeof b === 'string';
}
