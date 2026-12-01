import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { inr } from '../../shared/rich-text';
import { Api } from '../core/api';
import { Seo } from '../core/seo';
import { contact, links } from '../core/site';
import { FitImage } from '../ui/fit-image';
import { Icon } from '../ui/icon';
import { PageHero } from '../ui/page-hero';
import { SampleBadge, SectionHead } from '../ui/section';

@Component({
  selector: 'app-scholarships-page',
  imports: [PageHero, SectionHead, SampleBadge, FitImage, Icon, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './scholarships.html',
})
export class ScholarshipsPage {
  private readonly api = inject(Api);
  protected readonly contact = contact;
  protected readonly links = links;
  protected readonly inr = inr;

  protected readonly data = toSignal(this.api.scholarships());
  private readonly stories = toSignal(this.api.stories(), { initialValue: [] });
  protected readonly beneficiaryStories = computed(() =>
    this.stories()
      .filter((s) => s.kind === 'Beneficiary story' || s.kind === 'Education success')
      .slice(0, 2),
  );

  constructor() {
    inject(Seo).set({
      title: 'Scholarship Programme',
      description: 'NAF Stars scholarships for girls in Bihar: ₹60,000 per year for undergraduate and postgraduate students, ₹12,000 per year for Class 11 and 12.',
    });
  }
}
