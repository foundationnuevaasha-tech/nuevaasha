import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { map, tap } from 'rxjs';
import { Api } from '../core/api';
import { formatDate, Seo } from '../core/seo';
import { contact, links } from '../core/site';
import { FitImage } from '../ui/fit-image';
import { Icon } from '../ui/icon';
import { PageHero, type Crumb } from '../ui/page-hero';
import { RichText } from '../ui/rich-text';
import { PageSkeleton } from '../ui/section';
import { NotFoundPage } from './not-found';

export const PER_PAGE = 6;

/** /blog and /blog/page/:n (page 1 lives at /blog; /blog/page/1 → 301 in server.ts). */
@Component({
  selector: 'app-blog-page',
  imports: [PageHero, FitImage, Icon, RouterLink, PageSkeleton, NotFoundPage],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './blog.html',
})
export class BlogPage {
  /** :n route param; absent on /blog. */
  readonly n = input<string>();

  private readonly seo = inject(Seo);
  protected readonly contact = contact;
  protected readonly formatDate = formatDate;

  private readonly all = toSignal(inject(Api).posts());
  protected readonly loading = computed(() => this.all() === undefined);
  protected readonly page = computed(() => (this.n() === undefined ? 1 : Number(this.n())));
  protected readonly pages = computed(() => Math.max(1, Math.ceil((this.all()?.length ?? 0) / PER_PAGE)));
  protected readonly valid = computed(() => Number.isInteger(this.page()) && this.page() >= 1 && this.page() <= this.pages());
  private readonly posts = computed(() => (this.all() ?? []).slice((this.page() - 1) * PER_PAGE, this.page() * PER_PAGE));
  protected readonly featured = computed(() => (this.page() === 1 ? this.posts()[0] : undefined));
  protected readonly rest = computed(() => (this.page() === 1 ? this.posts().slice(1) : this.posts()));
  protected readonly pageNumbers = computed(() => Array.from({ length: this.pages() }, (_, i) => i + 1));
  protected readonly crumbs = computed<Crumb[]>(() => (this.page() === 1 ? [{ label: 'Blog' }] : [{ label: 'Blog', href: '/blog' }, { label: `Page ${this.page()}` }]));
  protected href = (n: number) => (n === 1 ? '/blog' : `/blog/page/${n}`);

  constructor() {
    effect(() => {
      if (this.loading()) return;
      if (!this.valid()) return; // <app-not-found-page> sets the 404
      if (this.page() === 1)
        this.seo.set({ title: 'Blog & Monthly Updates', description: "Monthly updates on Nueva Asha Foundation's projects, activities, events, scholarships and community programmes." });
      else this.seo.set({ title: `Blog — page ${this.page()}` });
    });
  }
}

@Component({
  selector: 'app-post-page',
  imports: [FitImage, Icon, RichText, RouterLink, PageSkeleton, NotFoundPage],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './post.html',
})
export class PostPage {
  readonly slug = input.required<string>();
  private readonly api = inject(Api);
  private readonly seo = inject(Seo);
  protected readonly links = links;
  protected readonly formatDate = formatDate;

  protected readonly post = rxResource({
    params: () => this.slug(),
    stream: ({ params }) =>
      this.api.post(params).pipe(
        tap((p) => {
          if (!p) return this.seo.notFound();
          this.seo.set({
            title: p.seoTitle || p.title,
            description: p.seoDescription || p.excerpt,
            image: p.image,
            type: 'article',
            jsonLd: {
              '@context': 'https://schema.org',
              '@type': 'BlogPosting',
              headline: p.title,
              description: p.excerpt,
              image: p.image,
              author: { '@type': 'Organization', name: p.author },
              ...(p.undated || !p.publishedAt ? {} : { datePublished: p.publishedAt }),
            },
          });
        }),
      ),
  });
  protected readonly more = rxResource({
    params: () => this.slug(),
    stream: ({ params }) => this.api.posts().pipe(map((ps) => ps.filter((p) => p.slug !== params).slice(0, 2))),
  });
}
