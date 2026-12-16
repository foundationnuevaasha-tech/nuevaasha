import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { contact, map } from '../core/site';
import { Icon } from './icon';

/** Google map of the office with an "Open in Google Maps / directions" link. Loads lazily. */
@Component({
  selector: 'app-address-map',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="overflow-hidden rounded-2xl bg-sand ring-1 ring-black/5">
      <iframe [src]="src" title="Map showing Nueva Asha Foundation, {{ address }}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"
        class="block aspect-[4/3] w-full border-0 sm:aspect-[16/10]" allowfullscreen></iframe>
      <a [href]="openUrl" target="_blank" rel="noopener noreferrer"
        class="flex items-center justify-between gap-3 bg-white px-4 py-3 text-sm font-semibold text-leaf-800 transition hover:bg-cream">
        <span class="inline-flex items-center gap-2"><app-icon name="pin" class="h-4 w-4 text-gold-500" /> Get directions in Google Maps</span>
        <app-icon name="arrow" class="h-4 w-4" />
      </a>
    </div>
  `,
})
export class AddressMap {
  protected readonly address = contact.address;
  protected readonly openUrl = map.open;
  // Constant, trusted URL (not user input), so bypassing Angular's resource-URL check is safe here.
  protected readonly src = inject(DomSanitizer).bypassSecurityTrustResourceUrl(map.embed);
}
