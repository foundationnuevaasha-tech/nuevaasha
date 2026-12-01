import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api';
import { Seo } from '../core/seo';
import { FitImage } from '../ui/fit-image';
import { Icon } from '../ui/icon';
import { PageHero } from '../ui/page-hero';

@Component({
  selector: 'app-projects-page',
  imports: [PageHero, FitImage, Icon, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-hero [crumbs]="[{ label: 'Projects' }]" eyebrow="Programmes & Projects">
      Explore Projects
      <span lead>Transforming lives through education, empowerment, and opportunity across Bihar</span>
    </app-page-hero>
    <section class="pb-24">
      <div class="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:px-8">
        @for (p of projects(); track p.id; let i = $index) {
          <a [routerLink]="['/projects', p.slug]" class="group grid overflow-hidden rounded-[2rem] bg-white ring-1 ring-black/5 transition hover:shadow-2xl hover:shadow-leaf-900/10 md:grid-cols-2">
            <div [class]="'relative aspect-[16/10] overflow-hidden md:aspect-auto md:min-h-[22rem] ' + (i % 2 ? 'md:order-2' : '')">
              <app-fit-image [src]="p.image" alt="" sizes="(min-width:768px) 50vw, 100vw" [priority]="i === 0" imgClass="transition duration-700 group-hover:scale-105" />
            </div>
            <div class="flex flex-col justify-center p-8 sm:p-12">
              <p class="text-xs font-bold uppercase tracking-[0.2em] text-violet-600">{{ p.category }}</p>
              <h2 class="mt-3 font-display text-3xl leading-tight text-leaf-950 sm:text-4xl">{{ p.title }}</h2>
              <p class="mt-4 text-lg leading-relaxed text-muted">{{ p.summary }}</p>
              @if (p.location) {
                <p class="mt-4 inline-flex items-center gap-1.5 text-sm text-muted"><app-icon name="pin" class="h-4 w-4 text-leaf-600" /> {{ p.location }}</p>
              }
              <span class="mt-8 inline-flex items-center gap-2 font-semibold text-violet-600">
                View project <app-icon name="arrow" class="h-4 w-4 transition group-hover:translate-x-1" />
              </span>
            </div>
          </a>
        }
      </div>
    </section>
  `,
})
export class ProjectsPage {
  protected readonly projects = toSignal(inject(Api).projects(), { initialValue: [] });
  constructor() {
    inject(Seo).set({ title: 'Programmes & Projects', description: 'Scholarships, career guidance and community education programmes run by Nueva Asha Foundation across Bihar.' });
  }
}
