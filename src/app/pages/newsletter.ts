import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { tap } from 'rxjs';
import { monthLabel, sectionsInOrder } from '../../shared/newsletter-format';
import { Api } from '../core/api';
import { Seo } from '../core/seo';
import { FitImage } from '../ui/fit-image';
import { NewsletterForm, TokenForm } from '../ui/forms';
import { Icon } from '../ui/icon';
import { PageHero } from '../ui/page-hero';
import { RichText } from '../ui/rich-text';
import { PageSkeleton } from '../ui/section';
import { NotFoundPage } from './not-found';

@Component({
  selector: 'app-newsletter-page',
  imports: [PageHero, NewsletterForm, FitImage, Icon, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-hero [crumbs]="[{ label: 'Newsletter' }]" eyebrow="Newsletter">
      Stay in touch
      <span lead>Get our newsletters and other updates in your inbox. We confirm every sign-up by email before adding you to the list.</span>
    </app-page-hero>
    <section class="pb-24">
      <div class="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div class="rounded-[2rem] bg-white p-8 ring-1 ring-black/5 sm:p-10">
          <h2 class="font-display text-3xl text-leaf-950">Subscribe</h2>
          <div class="mt-6"><app-newsletter-form label="Your email address" /></div>
        </div>
        <div class="rounded-[2rem] bg-violet-50 p-8 ring-1 ring-violet-100 sm:p-10">
          <h2 class="font-display text-3xl text-violet-700">What you’ll receive</h2>
          <ul class="mt-6 space-y-3">
            @for (p of points; track p) {
              <li class="flex items-start gap-3 text-lg text-ink/85"><app-icon name="check" class="mt-1 h-5 w-5 text-leaf-600" /> {{ p }}</li>
            }
          </ul>
        </div>
      </div>
    </section>
    @if (issues().length > 0) {
      <section aria-labelledby="archive" class="pb-24">
        <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 id="archive" class="font-display text-3xl text-leaf-950">Past editions</h2>
          <div class="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            @for (i of issues(); track i.id) {
              <a [routerLink]="['/newsletter/issues', i.slug]" class="group flex flex-col overflow-hidden rounded-[2rem] bg-white ring-1 ring-black/5 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-leaf-900/10">
                @if (i.cover) {
                  <div class="relative aspect-[16/10] overflow-hidden">
                    <app-fit-image [src]="i.cover" alt="" sizes="(min-width:1024px) 33vw, (min-width:768px) 50vw, 100vw" imgClass="transition duration-700 group-hover:scale-105" />
                  </div>
                }
                <div class="flex flex-1 flex-col p-7">
                  <p class="text-xs font-bold uppercase tracking-[0.18em] text-violet-600">{{ monthLabel(i.month) }}</p>
                  <h3 class="mt-2 flex-1 font-display text-2xl text-leaf-950">{{ i.title }}</h3>
                  <span class="mt-6 inline-flex items-center gap-2 font-semibold text-violet-600">Read this edition <app-icon name="arrow" class="h-4 w-4 transition group-hover:translate-x-1" /></span>
                </div>
              </a>
            }
          </div>
        </div>
      </section>
    }
  `,
})
export class NewsletterPage {
  protected readonly issues = toSignal(inject(Api).issues(), { initialValue: [] });
  protected readonly monthLabel = monthLabel;
  protected readonly points = [
    'Project and field updates',
    'Scholarship announcements and results',
    'Stories from students and communities',
    'No spam; unsubscribe from any email with one click',
  ];
  constructor() {
    inject(Seo).set({ title: 'Newsletter', description: 'Subscribe to newsletters and updates from Nueva Asha Foundation: project news, scholarship updates and stories.' });
  }
}

/** /newsletter/confirm?token=… and /newsletter/unsubscribe?token=… — the action only happens on the button press (POST). */
@Component({
  selector: 'app-newsletter-token-page',
  imports: [PageHero, TokenForm],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-hero [crumbs]="[{ label: 'Newsletter', href: '/newsletter' }, { label: kind() === 'confirm' ? 'Confirm' : 'Unsubscribe' }]">
      {{ kind() === 'confirm' ? 'Confirm your subscription' : 'Unsubscribe' }}
      <span lead>{{ kind() === 'confirm' ? 'Press the button below to start receiving our newsletters and updates.' : 'Press the button below and we will stop sending you the newsletter.' }}</span>
    </app-page-hero>
    <section class="mx-auto max-w-7xl px-4 pb-24 sm:px-6 lg:px-8">
      <app-token-form [kind]="kind()" [token]="token() ?? ''" />
    </section>
  `,
})
export class NewsletterTokenPage {
  /** From route data. */
  readonly kind = input.required<'confirm' | 'unsubscribe'>();
  /** ?token= query param. */
  readonly token = input<string>();
  private readonly seo = inject(Seo);
  ngOnInit() {
    this.seo.set({ title: this.kind() === 'confirm' ? 'Confirm subscription' : 'Unsubscribe', noindex: true });
  }
}

@Component({
  selector: 'app-issue-page',
  imports: [FitImage, NewsletterForm, RichText, Icon, RouterLink, PageSkeleton, NotFoundPage],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './issue.html',
})
export class IssuePage {
  readonly slug = input.required<string>();
  private readonly api = inject(Api);
  private readonly seo = inject(Seo);
  protected readonly monthLabel = monthLabel;

  protected readonly found = rxResource({
    params: () => this.slug(),
    stream: ({ params }) =>
      this.api.issue(params).pipe(
        tap((f) =>
          f
            ? this.seo.set({
                title: `${f.issue.title} · ${monthLabel(f.issue.month)}`,
                description: `Nueva Asha Foundation newsletter, ${monthLabel(f.issue.month)}: beneficiary stories, project activities, scholarship updates and news.`,
              })
            : this.seo.notFound(),
        ),
      ),
  });
  protected readonly sections = computed(() => {
    const f = this.found.value();
    return f ? sectionsInOrder(f.issue) : [];
  });
  /** Internal links stay in the app; https links open normally. */
  protected isInternal = (href: string) => href.startsWith('/') && !href.startsWith('//');
}
