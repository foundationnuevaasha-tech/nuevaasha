import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { contact, links, type NavProject } from '../core/site';
import { NewsletterForm } from '../ui/forms';
import { Icon } from '../ui/icon';

@Component({
  selector: 'app-footer',
  imports: [RouterLink, Icon, NewsletterForm],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer class="relative overflow-hidden bg-leaf-950 text-white">
      <app-icon name="star" class="twinkle pointer-events-none absolute -right-10 -top-10 h-56 w-56 text-white/[0.03]" />

      <div class="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <!-- CTA band -->
        <div class="relative mb-16 overflow-hidden rounded-[2rem] bg-gradient-to-r from-leaf-600 to-leaf-700 p-8 sm:p-12">
          <app-icon name="star" class="twinkle absolute right-10 top-6 h-10 w-10 text-gold-400" />
          <app-icon name="star" class="twinkle absolute right-28 top-20 h-6 w-6 text-violet-100 [animation-delay:1.2s]" />
          <div class="relative flex flex-col justify-between gap-8 md:flex-row md:items-center">
            <div>
              <p class="text-xs font-bold uppercase tracking-[0.22em] text-gold-300">Empower</p>
              <h2 class="mt-3 max-w-xl font-display text-3xl leading-tight sm:text-4xl">Join us in supporting girl child education initiatives.</h2>
            </div>
            <a [routerLink]="links.donate"
              class="inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-gold-400 px-7 py-4 font-semibold text-leaf-950 shadow-lg shadow-black/20 transition hover:-translate-y-0.5 hover:bg-gold-300 md:self-auto">
              <app-icon name="heart" class="h-4 w-4" /> Donate Now
            </a>
          </div>
        </div>

        <div class="grid gap-12 lg:grid-cols-12">
          <!-- Brand -->
          <div class="lg:col-span-4">
            <div class="inline-flex rounded-3xl bg-white p-5 shadow-2xl shadow-black/30">
              <img src="/images/logo.png" alt="Nueva Asha Foundation" width="600" height="739" loading="lazy" class="h-32 w-auto" />
            </div>
            <div class="mt-6">
              <p class="text-xs font-semibold uppercase tracking-[0.2em] text-white/50">Follow Us</p>
              <a [href]="contact.instagram" target="_blank" rel="noopener noreferrer" aria-label="Instagram"
                class="mt-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 transition hover:bg-gold-400 hover:text-leaf-950">
                <app-icon name="instagram" class="h-5 w-5" />
              </a>
            </div>
          </div>

          <!-- Inspire -->
          <div class="lg:col-span-2">
            <h3 class="font-display text-2xl">Inspire</h3>
            <ul class="mt-5 space-y-3 text-white/70">
              @for (p of projects(); track p.href) {
                <li><a [routerLink]="p.href" class="hover:text-gold-300">{{ p.name }}</a></li>
              }
              <li><a routerLink="/scholarships" class="hover:text-gold-300">Scholarships</a></li>
              <li><a [routerLink]="links.stars2026" class="hover:text-gold-300">NAF Stars 2026</a></li>
            </ul>
          </div>

          <div class="lg:col-span-2">
            <h3 class="font-display text-2xl">Explore</h3>
            <ul class="mt-5 space-y-3 text-white/70">
              <li><a routerLink="/about" class="hover:text-gold-300">About us</a></li>
              <li><a routerLink="/stories" class="hover:text-gold-300">Stories</a></li>
              <li><a [routerLink]="links.blog" class="hover:text-gold-300">Blog &amp; updates</a></li>
              <li><a routerLink="/gallery" class="hover:text-gold-300">Gallery</a></li>
              <li><a routerLink="/partners" class="hover:text-gold-300">Partners</a></li>
              <li><a routerLink="/contact" class="hover:text-gold-300">Contact</a></li>
            </ul>
          </div>

          <!-- Stay in touch -->
          <div class="lg:col-span-4">
            <h3 class="font-display text-2xl">Stay in Touch</h3>
            <ul class="mt-3 space-y-0.5 text-white/80">
              <li>
                <a [href]="'mailto:' + contact.email" class="inline-flex min-h-11 items-center gap-3 break-all hover:text-gold-300">
                  <app-icon name="mail" class="h-5 w-5 text-gold-400" /> {{ contact.email }}
                </a>
              </li>
              <li>
                <a [href]="contact.phoneHref" class="inline-flex min-h-11 items-center gap-3 hover:text-gold-300">
                  <app-icon name="phone" class="h-5 w-5 text-gold-400" /> {{ contact.phone }}
                </a>
              </li>
            </ul>
            <div class="mt-8">
              <app-newsletter-form tone="dark" label="Subscribe for updates now" button="Subscribe" />
            </div>
          </div>
        </div>

        <div class="mt-14 flex flex-col gap-4 border-t border-white/10 py-6 text-sm text-white/55 md:flex-row md:items-center md:justify-between">
          <p>© 2026 Nueva Asha Foundation. All rights reserved.</p>
          <ul class="flex flex-wrap gap-x-6 gap-y-2">
            <li><a [routerLink]="links.privacy" class="hover:text-white">Privacy Policy</a></li>
            <li><a [routerLink]="links.refund" class="hover:text-white">Refund Policy</a></li>
            <li><a [routerLink]="links.terms" class="hover:text-white">Terms and Conditions</a></li>
          </ul>
        </div>
      </div>
    </footer>
  `,
})
export class Footer {
  readonly projects = input.required<NavProject[]>();
  protected readonly contact = contact;
  protected readonly links = links;
}
