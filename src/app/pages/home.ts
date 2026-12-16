import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { FIELD } from '../../shared/field-photos';
import { inr } from '../../shared/rich-text';
import { Api } from '../core/api';
import { DEFAULT_DESCRIPTION, DEFAULT_TITLE, Seo } from '../core/seo';
import { contact, links, map } from '../core/site';
import { AddressMap } from '../ui/address-map';
import { BiharMap } from '../ui/bihar-map';
import { CdnPipe } from '../ui/cdn.pipe';
import { CountUp } from '../ui/count-up';
import { FitImage } from '../ui/fit-image';
import { ContactForm, NewsletterForm } from '../ui/forms';
import { HeroCarousel } from '../ui/hero-carousel';
import { Icon, type IconName } from '../ui/icon';
import { Reveal } from '../ui/reveal';
import { Eyebrow, SampleBadge, SectionHead } from '../ui/section';

/* Content below is migrated verbatim from nuevaasha.org. */
const WHAT_WE_DO = [
  { title: 'Higher Education Support for Girls', intro: 'We support girls at risk of dropping out after Class 10 with', items: ['Scholarships and tuition aid', 'Mentoring and career guidance', 'Transport and digital access'], image: FIELD.snehaKadamkuan.src, tag: 'bg-violet-600' },
  { title: 'Women & Community Empowerment', intro: 'Grassroots programs in:', items: ['Health and hygiene', 'Digital literacy and entrepreneurship', 'Rights awareness and vocational skills'], image: FIELD.snehaLohanipur.src, tag: 'bg-leaf-600' },
  { title: 'Social Welfare & Relief Services', intro: 'Support for vulnerable groups including:', items: ['Elderly and homeless', 'Children in need', 'Disabled and families in crisis'], image: FIELD.children.src, tag: 'bg-navy-700' },
  // No field photo of this work yet, so the card uses a brand colour instead of a stock image.
  { title: 'Startup Incubation & Policy Advocacy', intro: 'We foster inclusive growth through:', items: ['Support for rural and women-led businesses', 'Research and advocacy for systemic change'], image: '', tag: 'bg-gold-500' },
];

const PROVIDE = [
  'Tuition, exams, transport, and digital access',
  'Anaemia control and menstrual hygiene kits',
  'Life skills, mentorship, and local role models',
  'Pay-it-forward pledge: Graduates mentor or give back ₹6,000/year when employed',
];

/** "1,200" / "95%" / "21+" -> 1200 / 95 / 21; NaN when there's no number. */
const num = (v: string) => parseFloat(v.replace(/,/g, '').replace(/^[^\d.]+/, ''));

const SDGS = [
  { src: '/images/sdg-04.jpg', alt: 'SDG 4: Quality Education' },
  { src: '/images/sdg-03.jpg', alt: 'SDG 3: Good Health and Well-being' },
  { src: '/images/sdg-05.jpg', alt: 'SDG 5: Gender Equality' },
  { src: '/images/sdg-08.jpg', alt: 'SDG 8: Decent Work and Economic Growth' },
];

@Component({
  selector: 'app-home-page',
  imports: [NgTemplateOutlet, RouterLink, HeroCarousel, FitImage, CdnPipe, AddressMap, Icon, Reveal, SectionHead, Eyebrow, SampleBadge, CountUp, BiharMap, NewsletterForm, ContactForm],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home.html',
})
export class HomePage {
  private readonly api = inject(Api);
  protected readonly links = links;
  protected readonly contact = contact;
  protected readonly inr = inr;
  protected readonly whatWeDo = WHAT_WE_DO;
  protected readonly provide = PROVIDE;
  /** Impact cards (edited in Admin → Homepage & carousel): current figure, target and progress towards it. */
  private readonly impactRaw = toSignal(this.api.impactStats(), { initialValue: [] });
  protected readonly outcomes = computed(() =>
    this.impactRaw().map((s) => {
      const cur = num(s.current), tgt = num(s.target);
      const pct = s.current && tgt > 0 && !isNaN(cur) ? Math.max(0, Math.min(100, Math.round((cur / tgt) * 100))) : null;
      return { ...s, hasCurrent: !!s.current, currentIsText: !!s.current && !/\d/.test(s.current), pct };
    })
  );
  protected readonly sdgs = SDGS;
  protected readonly contactRows: { icon: IconName; label: string; value: string; href?: string; c: string }[] = [
    { icon: 'phone', label: 'Contact', value: contact.phone, href: contact.phoneHref, c: 'bg-leaf-50 text-leaf-700' },
    { icon: 'mail', label: 'Support', value: contact.email, href: `mailto:${contact.email}`, c: 'bg-violet-50 text-violet-600' },
    { icon: 'pin', label: 'Address', value: contact.address, href: map.open, c: 'bg-gold-300/30 text-gold-500' },
  ];

  protected readonly slides = toSignal(this.api.slides(), { initialValue: [] });
  private readonly sectionsRaw = toSignal(this.api.homeSections(), { initialValue: [] });
  protected readonly sections = computed(() => this.sectionsRaw().filter((s) => s.enabled));
  protected readonly projects = toSignal(this.api.projects(), { initialValue: [] });
  protected readonly schol = toSignal(this.api.scholarships());
  protected readonly stories = toSignal(this.api.stories(), { initialValue: [] });
  protected readonly posts = toSignal(this.api.posts(), { initialValue: [] });
  private readonly gallery = toSignal(this.api.gallery(), { initialValue: [] });
  protected readonly galleryImages = computed(() => this.gallery().flatMap((a) => a.images).slice(0, 6));

  constructor() {
    inject(Seo).set({ title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION });
  }
}
