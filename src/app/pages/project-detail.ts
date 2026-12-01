import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { tap } from 'rxjs';
import { Api } from '../core/api';
import { Seo } from '../core/seo';
import { links } from '../core/site';
import { FitImage } from '../ui/fit-image';
import { Icon } from '../ui/icon';
import { PageSkeleton } from '../ui/section';
import { NotFoundPage } from './not-found';

const STATUS = { ongoing: 'Ongoing', completed: 'Completed', planned: 'Planned' } as const;
const FEATURE_COLORS = ['bg-leaf-600', 'bg-violet-600', 'bg-gold-500'];

@Component({
  selector: 'app-project-detail',
  imports: [RouterLink, FitImage, Icon, PageSkeleton, NotFoundPage],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './project-detail.html',
})
export class ProjectDetailPage {
  /** :slug route param (withComponentInputBinding). */
  readonly slug = input.required<string>();

  private readonly api = inject(Api);
  private readonly seo = inject(Seo);
  protected readonly links = links;
  protected readonly status = STATUS;
  protected readonly featureColors = FEATURE_COLORS;

  protected readonly project = rxResource({
    params: () => this.slug(),
    stream: ({ params }) =>
      this.api.project(params).pipe(
        tap((p) =>
          p
            ? this.seo.set({ title: p.seoTitle || p.title, description: p.seoDescription || p.summary, image: p.image })
            : this.seo.notFound(),
        ),
      ),
  });
  private readonly all = toSignal(this.api.projects(), { initialValue: [] });
  protected readonly others = computed(() => this.all().filter((p) => p.id !== this.project.value()?.id));
}
