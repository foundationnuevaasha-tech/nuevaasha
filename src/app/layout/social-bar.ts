import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { bank, contact } from '../core/site';
import { Icon, type IconName } from '../ui/icon';

/**
 * Floating contact options (public site only). Only channels the foundation actually uses.
 * - Wide screens (1400px+, where there is room beside the content): slim vertical bar on the right edge;
 *   hovering/focusing an icon slides out its label.
 * - Phones, tablets & laptops: one round "Contact" button bottom-right that opens the options upward,
 *   so the page content is never covered.
 */
const ITEMS: { label: string; detail: string; href: string; icon: IconName; color: string; external?: boolean }[] = [
  { label: 'WhatsApp', detail: contact.phone, href: bank.whatsapp, icon: 'whatsapp', color: 'bg-[#25D366] text-white', external: true },
  { label: 'Call us', detail: contact.phone, href: contact.phoneHref, icon: 'phone', color: 'bg-leaf-700 text-white' },
  { label: 'Email', detail: contact.email, href: `mailto:${contact.email}`, icon: 'mail', color: 'bg-violet-600 text-white' },
  {
    label: 'Instagram',
    detail: '@nuevaashafoundation',
    href: contact.instagram,
    icon: 'instagram',
    color: 'bg-gradient-to-br from-[#f58529] via-[#dd2a7b] to-[#8134af] text-white',
    external: true,
  },
];

@Component({
  selector: 'app-social-bar',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'open.set(false)', '(document:pointerdown)': 'onDown($event)' },
  template: `
    <!-- Desktop: side bar -->
    <nav aria-label="Contact and social media" class="fixed right-0 top-1/2 z-40 hidden -translate-y-1/2 min-[1400px]:block">
      <ul class="rounded-l-2xl bg-white p-1.5 shadow-xl shadow-leaf-950/15 ring-1 ring-black/5">
        @for (it of items; track it.label) {
          <li class="relative py-0.5">
            <a [href]="it.href" [attr.target]="it.external ? '_blank' : null" [attr.rel]="it.external ? 'noopener noreferrer' : null"
              [attr.aria-label]="it.label + ': ' + it.detail" class="group/s flex items-center focus-visible:outline-none">
              <span aria-hidden="true"
                class="pointer-events-none absolute right-full mr-3 translate-x-2 whitespace-nowrap rounded-xl bg-leaf-950 px-3.5 py-2 text-sm text-white opacity-0 shadow-lg transition duration-200 group-hover/s:translate-x-0 group-hover/s:opacity-100 group-focus-visible/s:translate-x-0 group-focus-visible/s:opacity-100">
                <span class="block font-semibold">{{ it.label }}</span>
                <span class="block text-xs text-white/70">{{ it.detail }}</span>
              </span>
              <span [class]="'inline-flex h-10 w-10 items-center justify-center rounded-xl transition group-hover/s:scale-110 group-focus-visible/s:ring-2 group-focus-visible/s:ring-leaf-500 group-focus-visible/s:ring-offset-2 ' + it.color">
                <app-icon [name]="it.icon" class="h-5 w-5" />
              </span>
            </a>
          </li>
        }
      </ul>
    </nav>

    <!-- Phones, tablets & laptops: one button that opens the options -->
    <div class="fixed bottom-4 right-4 z-40 min-[1400px]:hidden">
      <ul id="contact-options" aria-label="Contact and social media" [class]="'mb-3 flex flex-col items-end gap-2.5 ' + (open() ? '' : 'pointer-events-none')">
        @for (it of items; track it.label; let i = $index) {
          <li [style.transition-delay]="open() ? (items.length - 1 - i) * 40 + 'ms' : '0ms'"
            [class]="'transition duration-200 motion-reduce:transition-none ' + (open() ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0')">
            <a [href]="it.href" [attr.target]="it.external ? '_blank' : null" [attr.rel]="it.external ? 'noopener noreferrer' : null"
              [attr.tabindex]="open() ? 0 : -1" (click)="open.set(false)" class="flex items-center gap-2.5">
              <span class="rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-leaf-950 shadow-md ring-1 ring-black/5">{{ it.label }}</span>
              <span [class]="'inline-flex h-11 w-11 items-center justify-center rounded-full shadow-lg shadow-black/20 ' + it.color"><app-icon [name]="it.icon" class="h-5 w-5" /></span>
            </a>
          </li>
        }
      </ul>
      <div class="flex justify-end">
        <button type="button" (click)="open.set(!open())" [attr.aria-expanded]="open()" aria-controls="contact-options"
          [attr.aria-label]="open() ? 'Close contact options' : 'Contact us'"
          [class]="'inline-flex h-14 w-14 items-center justify-center rounded-full text-white shadow-xl shadow-leaf-950/30 transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-leaf-300 ' + (open() ? 'bg-leaf-950' : 'bg-leaf-700')">
          @if (open()) {
            <svg viewBox="0 0 24 24" class="h-6 w-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          } @else {
            <svg viewBox="0 0 24 24" class="h-6 w-6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.6 8.6 0 0 1-3.9-.9L3 20l1.1-4.6A8.4 8.4 0 0 1 12 3a8.4 8.4 0 0 1 9 8.5z" />
              <path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01" stroke-width="2.6" />
            </svg>
          }
        </button>
      </div>
    </div>
  `,
})
export class SocialBar {
  private readonly host = inject(ElementRef<HTMLElement>);
  protected readonly items = ITEMS;
  protected readonly open = signal(false);
  protected onDown(e: PointerEvent) {
    if (this.open() && !this.host.nativeElement.contains(e.target as Node)) this.open.set(false);
  }
}
