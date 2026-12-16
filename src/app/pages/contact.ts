import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Seo } from '../core/seo';
import { contact, map } from '../core/site';
import { AddressMap } from '../ui/address-map';
import { ContactForm } from '../ui/forms';
import { Icon, type IconName } from '../ui/icon';
import { PageHero } from '../ui/page-hero';

@Component({
  selector: 'app-contact-page',
  imports: [PageHero, ContactForm, AddressMap, Icon, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-hero [crumbs]="[{ label: 'Contact' }]" eyebrow="Contact">
      Get in Touch with Us
      <span lead>We are dedicated to empowering girls through education. Reach out to learn more about our initiatives and how you can help.</span>
    </app-page-hero>
    <section class="pb-24">
      <div class="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div class="space-y-6 lg:col-span-4">
          <ul class="space-y-3">
            @for (r of rows; track r.label) {
              <li>
                @if (r.href) {
                  <a [href]="r.href" [attr.target]="r.href.startsWith('http') ? '_blank' : null" [attr.rel]="r.href.startsWith('http') ? 'noopener noreferrer' : null"
                    class="flex gap-4 rounded-2xl bg-white p-4 ring-1 ring-black/5 transition hover:ring-leaf-500">
                    <ng-container *ngTemplateOutlet="inner; context: { $implicit: r }" />
                  </a>
                } @else {
                  <div class="flex gap-4 rounded-2xl bg-white p-4 ring-1 ring-black/5"><ng-container *ngTemplateOutlet="inner; context: { $implicit: r }" /></div>
                }
              </li>
            }
          </ul>
          <app-address-map />
        </div>
        <div class="rounded-[2rem] bg-white p-6 shadow-sm ring-1 ring-black/5 sm:p-10 lg:col-span-8">
          <h2 class="font-display text-3xl text-leaf-950">Send us a message</h2>
          <p class="mb-6 mt-1 text-sm text-muted">Fields marked * are required. We use your details only to reply to you.</p>
          <app-contact-form />
        </div>
      </div>
    </section>

    <ng-template #inner let-r>
      <span class="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-leaf-50 text-leaf-700"><app-icon [name]="r.icon" class="h-5 w-5" /></span>
      <span class="min-w-0">
        <span class="block text-xs font-bold uppercase tracking-[0.18em] text-muted">{{ r.label }}</span>
        <span class="mt-0.5 block break-words font-semibold text-leaf-950">{{ r.value }}</span>
      </span>
    </ng-template>
  `,
})
export class ContactPage {
  protected readonly rows: { icon: IconName; label: string; value: string; href?: string }[] = [
    { icon: 'phone', label: 'Phone', value: contact.phone, href: contact.phoneHref },
    { icon: 'mail', label: 'Email', value: contact.email, href: `mailto:${contact.email}` },
    { icon: 'pin', label: 'Address', value: contact.address, href: map.open },
    { icon: 'instagram', label: 'Instagram', value: '@nuevaashafoundation', href: contact.instagram },
  ];
  constructor() {
    inject(Seo).set({ title: 'Contact Us', description: 'Contact Nueva Asha Foundation in Patna, Bihar. Phone +91 87091 24026, email admin@nuevaasha.org.' });
  }
}
