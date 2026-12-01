import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Seo } from '../core/seo';
import { contact } from '../core/site';
import { FitImage } from '../ui/fit-image';
import { Icon } from '../ui/icon';
import { PageHero } from '../ui/page-hero';
import { en, hi, notes } from './stars-content';

const FORM_EN = 'https://forms.gle/CMmKaN1t5Ze5fUju9';
const FORM_HI = 'https://forms.gle/HkoNjLnydbSWQtVS6';

@Component({
  selector: 'app-naf-stars-2026-page',
  imports: [PageHero, FitImage, Icon, NgTemplateOutlet, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-hero [crumbs]="[{ label: 'NAF Stars 2026' }]" eyebrow="NAF Stars 2026">
      {{ en.title }}
      <span lead>Last Date of Application: <strong class="text-leaf-900">June 2, 2026</strong></span>
      <div extra class="mt-8 flex flex-wrap gap-3">
        <a [href]="formEn" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 rounded-full bg-violet-600 px-7 py-4 font-semibold text-white shadow-xl shadow-violet-600/25 transition hover:-translate-y-0.5 hover:bg-violet-700">
          Apply Now <span class="rounded-full bg-white/15 px-2 py-0.5 text-xs">English Form</span>
        </a>
        <a [href]="formHi" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 rounded-full bg-white px-7 py-4 font-semibold text-leaf-900 ring-1 ring-leaf-900/15 transition hover:ring-leaf-600">
          अभी आवेदन करें <span class="rounded-full bg-leaf-50 px-2 py-0.5 text-xs">हिंदी फॉर्म</span>
        </a>
      </div>
    </app-page-hero>

    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="relative aspect-[4/1] overflow-hidden rounded-[2rem] shadow-xl shadow-leaf-900/10 ring-1 ring-black/5">
        <app-fit-image src="/images/stars-2026.jpg" alt="NAF Stars 2026" [priority]="true" sizes="(min-width:1280px) 1216px, 100vw" />
      </div>
    </div>

    <!-- Language switch — sticky tabs -->
    <div class="sticky top-16 z-30 mt-12 border-y border-black/5 bg-cream/90 backdrop-blur">
      <div class="mx-auto flex max-w-7xl gap-2 px-4 py-3 sm:px-6 lg:px-8">
        <a [routerLink]="[]" fragment="english" class="rounded-full bg-white px-4 py-2 text-sm font-semibold text-leaf-900 ring-1 ring-black/5 hover:ring-leaf-500">English</a>
        <a [routerLink]="[]" fragment="hindi" class="rounded-full bg-white px-4 py-2 text-sm font-semibold text-leaf-900 ring-1 ring-black/5 hover:ring-leaf-500">हिंदी</a>
        <a [routerLink]="[]" fragment="note" class="rounded-full bg-white px-4 py-2 text-sm font-semibold text-leaf-900 ring-1 ring-black/5 hover:ring-leaf-500">Important Note</a>
      </div>
    </div>

    <div class="mx-auto max-w-7xl space-y-20 px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
      <ng-container *ngTemplateOutlet="lang; context: { id: 'english', label: 'English', data: en, cta: 'Apply Now', form: formEn }" />
      <ng-container *ngTemplateOutlet="lang; context: { id: 'hindi', label: 'हिंदी', data: hi, cta: 'अभी आवेदन करें', form: formHi }" />

      <section id="note" class="scroll-mt-28 overflow-hidden rounded-[2rem] bg-leaf-950 text-white">
        <div class="p-8 sm:p-12">
          <p class="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-gold-300"><app-icon name="star" class="h-3 w-3" /> Important Note / महत्वपूर्ण सूचना</p>
          <ul class="mt-8 grid gap-4 md:grid-cols-2">
            @for (n of notes; track n[0]) {
              <li class="rounded-2xl bg-white/5 p-5 ring-1 ring-white/10">
                <p class="text-white/90">{{ n[0] }}</p>
                <p class="mt-2 text-sm text-white/60">{{ n[1] }}</p>
              </li>
            }
          </ul>
        </div>
        <div class="flex flex-col gap-4 border-t border-white/10 bg-white/[0.03] px-8 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-12">
          <p class="text-white/80">Last Date of Application: <strong class="text-gold-300">June 2, 2026</strong></p>
          <a [href]="contact.phoneHref" class="inline-flex items-center gap-2 text-white/80 hover:text-white">
            <app-icon name="phone" class="h-4 w-4 text-gold-400" /> For assistance and questions contact: +91 8709124026
          </a>
        </div>
      </section>
    </div>

    <ng-template #lang let-id="id" let-label="label" let-data="data" let-cta="cta" let-form="form">
      <section [id]="id" class="scroll-mt-28">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <h2 class="font-display text-3xl text-leaf-950 sm:text-4xl">{{ label }}</h2>
          <a [href]="form" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 rounded-full bg-violet-600 px-6 py-3.5 font-semibold text-white shadow-lg shadow-violet-600/25 transition hover:-translate-y-0.5 hover:bg-violet-700">
            {{ cta }} <app-icon name="arrow" class="h-4 w-4" />
          </a>
        </div>
        <div class="mt-8 grid gap-5 lg:grid-cols-2">
          <ng-container *ngTemplateOutlet="criteria; context: { n: 1, block: data.academic, accent: 'bg-leaf-600' }" />
          <div class="grid gap-5"><ng-container *ngTemplateOutlet="criteria; context: { n: 2, block: data.admission, accent: 'bg-violet-600' }" /></div>
          <div class="lg:col-span-2"><ng-container *ngTemplateOutlet="criteria; context: { n: 3, block: data.preference, accent: 'bg-gold-500' }" /></div>
        </div>
      </section>
    </ng-template>

    <ng-template #criteria let-n="n" let-block="block" let-accent="accent">
      <div class="rounded-[1.75rem] bg-white p-7 ring-1 ring-black/5 sm:p-8">
        <div class="flex items-center gap-4">
          <span [class]="'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-display text-lg font-semibold text-white ' + accent">{{ n }}</span>
          <h3 class="font-display text-2xl leading-snug text-leaf-950">{{ block.h }}</h3>
        </div>
        @if (block.lead) {
          <p class="mt-4 text-muted">{{ block.lead }}</p>
        }
        <ul class="mt-5 space-y-3">
          @for (it of block.items; track it) {
            <li class="flex gap-3 leading-relaxed text-ink/85"><app-icon name="check" class="mt-1 h-5 w-5 rounded-full bg-leaf-50 p-1 text-leaf-600" /> {{ it }}</li>
          }
        </ul>
      </div>
    </ng-template>
  `,
})
export class NafStars2026Page {
  protected readonly en = en;
  protected readonly hi = hi;
  protected readonly notes = notes;
  protected readonly formEn = FORM_EN;
  protected readonly formHi = FORM_HI;
  protected readonly contact = contact;
  constructor() {
    inject(Seo).set({ title: 'NAF Stars 2026 — Scholarship' });
  }
}
