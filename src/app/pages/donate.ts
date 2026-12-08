import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FIELD } from '../../shared/field-photos';
import { Seo } from '../core/seo';
import { bank, contact } from '../core/site';
import { CdnPipe } from '../ui/cdn.pipe';
import { FitImage } from '../ui/fit-image';
import { CopyButton, DonorForm } from '../ui/forms';
import { Icon } from '../ui/icon';
import { PageHero } from '../ui/page-hero';

@Component({
  selector: 'app-donate-page',
  imports: [PageHero, FitImage, CdnPipe, CopyButton, DonorForm, Icon, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './donate.html',
})
export class DonatePage {
  protected readonly bank = bank;
  protected readonly contact = contact;
  protected readonly field = FIELD;
  protected readonly ways = [
    { title: 'One-Time Gift', body: 'Make a one-time donation to power our ongoing efforts', accent: 'bg-violet-600' },
    {
      title: 'Monthly Supporter',
      body: 'Join us as a monthly donor and become part of lasting change. Even a modest monthly contribution helps ensure stable, long-term impact for the girls and families we serve.',
      accent: 'bg-leaf-600',
    },
    {
      title: 'Annual Sponsorship',
      body: 'Sponsor a girl for a full year with ₹65,000. In return, you’ll receive periodic updates on her progress and the impact of your support.',
      accent: 'bg-gold-500',
      highlight: '₹65,000',
    },
    {
      title: 'Corporate Partnerships',
      body: 'Represent a company or organization? Collaborate with us through sponsorships or CSR initiatives. Partnering with NAF not only drives meaningful change—it reflects your brand’s commitment to social responsibility.',
      accent: 'bg-navy-700',
    },
  ];
  protected readonly bankRows = [
    { k: 'Account name', v: bank.accountName },
    { k: 'Account number', v: bank.accountNumber, mono: true },
    { k: 'IFSC code', v: bank.ifsc, mono: true },
    { k: 'Branch name', v: bank.branch },
  ];
  constructor() {
    inject(Seo).set({ title: 'Donate' });
  }
}
