import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { SampleBadge } from '../../ui/section';
import { Api, type ActionResult } from '../../core/api';
import { AdminData } from '../admin-data';
import { ActionForm, SubmitButton } from '../ui/action-form';
import { btn, Field, INPUT, LABEL, NoAccess, PageTitle, Panel, SelectField } from '../ui/admin-ui';
import { DeleteButton, EnableToggle, MediaPicker, MoveButtons } from '../ui/controls';

/* ════════════ Scholarships ════════════ */

@Component({
  selector: 'app-admin-scholarships',
  imports: [PageTitle, Panel, Field, ActionForm, SubmitButton, EnableToggle, NoAccess],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-title heading="Scholarship programme"
      lead="Update scholarship amounts and programme details shown on the Scholarships page and the homepage. Amount changes are recorded in the audit log." />
    @if (view.value(); as r) {
      @if (r.ok) {
        <app-panel heading="Show or hide categories" extra="mb-6">
          <ul class="flex flex-wrap gap-4">
            @for (s of list(); track s.id) {
              <li class="flex items-center gap-3 text-sm"><span class="font-medium">{{ s.title }}</span><app-enable-toggle list="scholarships" [id]="s.id" [enabled]="s.enabled" /></li>
            }
          </ul>
        </app-panel>
        <app-action-form action="admin/save-scholarships" formClass="block space-y-6">
          <div class="grid gap-6 lg:grid-cols-2">
            @for (s of list(); track s.id) {
              <app-panel [heading]="s.title">
                <div class="grid gap-4">
                  <app-field [name]="s.id + '.title'" label="Category name" [required]="true" [maxLength]="80" [value]="s.title" />
                  <app-field [name]="s.id + '.audience'" label="Who it is for" [required]="true" [maxLength]="200" [value]="s.audience" />
                  <div class="grid grid-cols-2 gap-4">
                    <app-field [name]="s.id + '.amount'" label="Amount (₹)" type="number" [required]="true" [value]="s.amount" />
                    <app-field [name]="s.id + '.period'" label="Period" [required]="true" [maxLength]="30" [value]="s.period" />
                  </div>
                  <app-field [name]="s.id + '.description'" label="Description" [required]="true" [textarea]="true" [rows]="3" [maxLength]="600" [value]="s.description" />
                </div>
              </app-panel>
            }
          </div>
          <app-panel heading="Programme information">
            <div class="grid gap-4 md:grid-cols-2">
              <app-field name="intro" label="Introduction" [required]="true" [textarea]="true" [rows]="3" [maxLength]="1000" [value]="r.data.scholarshipPage.intro" extra="md:col-span-2" />
              <app-field name="objectives" label="Objectives (one per line)" [textarea]="true" [rows]="4" [value]="r.data.scholarshipPage.objectives.join('\n')" />
              <app-field name="impact" label="Impact (one per line)" [textarea]="true" [rows]="4" [value]="r.data.scholarshipPage.impact.join('\n')" hint="Only verified figures." />
              <app-field name="enquiry" label="Enquiry information" [required]="true" [maxLength]="300" [value]="r.data.scholarshipPage.enquiry" extra="md:col-span-2" />
            </div>
          </app-panel>
          <app-submit pendingLabel="Saving…">Save scholarship information</app-submit>
        </app-action-form>
      } @else {
        <app-no-access what="this page" />
      }
    } @else {
      <p class="text-muted-foreground">Loading…</p>
    }
  `,
})
export class AdminScholarshipsPage {
  protected readonly view = inject(AdminData).view('content');
  protected readonly list = computed(() => {
    const r = this.view.value();
    return r?.ok ? [...r.data.scholarships].sort((a, b) => a.order - b.order) : [];
  });
}

/* ════════════ Partners ════════════ */

@Component({
  selector: 'app-admin-partners',
  imports: [PageTitle, Panel, Field, ActionForm, SubmitButton, MoveButtons, EnableToggle, DeleteButton, MediaPicker, SampleBadge, NoAccess],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-title heading="Partners & supporters" lead="Only list verified partnerships with logos the partner has approved. Reorder with the arrows; disable to hide without deleting." />
    @if (view.value(); as r) {
      @if (r.ok) {
        <div class="space-y-4">
          @for (p of list(); track p.id; let i = $index; let last = $last) {
            <app-panel>
              <details>
                <summary class="flex cursor-pointer list-none flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <span>
                    <span class="flex items-center gap-2 font-semibold text-leaf-950">
                      {{ p.name }}
                      @if (p.sample) {
                        <app-sample-badge />
                      }
                    </span>
                    <span class="text-sm text-muted-foreground">{{ p.category }}{{ p.website ? ' · ' + p.website : '' }} · click to edit</span>
                  </span>
                </summary>
                <app-action-form action="admin/save-partner" [hidden]="{ id: p.id }" formClass="mt-4 grid gap-4 border-t pt-4 md:grid-cols-2">
                  <app-field [idPrefix]="p.id + '-'" name="name" label="Organisation name" [required]="true" [maxLength]="100" [value]="p.name" />
                  <app-field [idPrefix]="p.id + '-'" name="category" label="Partnership category" [required]="true" [maxLength]="60" [value]="p.category" />
                  <app-field [idPrefix]="p.id + '-'" name="website" label="Website" [maxLength]="300" [value]="p.website" placeholder="https://…" />
                  <app-field [idPrefix]="p.id + '-'" name="description" label="Short description" [maxLength]="400" [value]="p.description" />
                  <div class="md:col-span-2">
                    <p class="mb-1.5 text-sm font-medium">Logo</p>
                    <app-media-picker [media]="r.data.media" name="logo" [value]="p.logo" [allowNone]="true" />
                  </div>
                  <div><app-submit pendingLabel="Saving…">Save partner</app-submit></div>
                </app-action-form>
              </details>
              <div class="mt-3 flex flex-wrap items-start gap-2">
                <app-move-buttons list="partners" [id]="p.id" [first]="i === 0" [last]="last" />
                <app-enable-toggle list="partners" [id]="p.id" [enabled]="p.enabled" />
                <app-delete-button list="partners" [id]="p.id" [name]="p.name" />
              </div>
            </app-panel>
          }
        </div>

        <app-panel heading="Add a partner" extra="mt-8">
          <app-action-form action="admin/save-partner" [resetOnSuccess]="true" formClass="grid gap-4 md:grid-cols-2">
            <app-field idPrefix="new-" name="name" label="Organisation name" [required]="true" [maxLength]="100" />
            <app-field idPrefix="new-" name="category" label="Partnership category" [required]="true" [maxLength]="60" placeholder="e.g. CSR supporter" />
            <app-field idPrefix="new-" name="website" label="Website" [maxLength]="300" placeholder="https://…" />
            <app-field idPrefix="new-" name="description" label="Short description" [maxLength]="400" />
            <div class="md:col-span-2">
              <p class="mb-1.5 text-sm font-medium">Logo (upload it in the Media library first)</p>
              <app-media-picker [media]="r.data.media" name="logo" [allowNone]="true" />
            </div>
            <div><app-submit pendingLabel="Adding…">Add partner</app-submit></div>
          </app-action-form>
        </app-panel>
      } @else {
        <app-no-access what="this page" />
      }
    } @else {
      <p class="text-muted-foreground">Loading…</p>
    }
  `,
})
export class AdminPartnersPage {
  protected readonly view = inject(AdminData).view('content');
  protected readonly list = computed(() => {
    const r = this.view.value();
    return r?.ok ? [...r.data.partners].sort((a, b) => a.order - b.order) : [];
  });
}

/* ════════════ Gallery ════════════ */

@Component({
  selector: 'app-admin-gallery',
  imports: [PageTitle, Panel, Field, SelectField, ActionForm, SubmitButton, MoveButtons, DeleteButton, MediaPicker, NoAccess],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-title heading="Gallery" lead="Organise photographs into albums. Every photo needs alt text describing it for visitors using screen readers." />
    @if (view.value(); as r) {
      @if (r.ok) {
        <div class="space-y-6">
          @for (a of albums(); track a.id) {
            <app-panel [heading]="a.title + ' · ' + a.category + ' (' + a.imgs.length + ')'">
              <ul class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                @for (img of a.imgs; track img.id; let i = $index; let last = $last) {
                  <li class="rounded-xl border p-3">
                    <div class="relative aspect-[4/3] overflow-hidden rounded-lg bg-sand"><img [src]="img.src" [alt]="img.alt" class="absolute inset-0 h-full w-full object-cover" /></div>
                    <app-action-form action="admin/save-image" [hidden]="{ id: img.id, albumId: a.id, src: img.src }" formClass="mt-3 block space-y-2">
                      <app-field [idPrefix]="img.id + '-'" name="caption" label="Caption" [maxLength]="200" [value]="img.caption" />
                      <app-field [idPrefix]="img.id + '-'" name="alt" label="Alt text" [required]="true" [maxLength]="200" [value]="img.alt" />
                      <app-submit size="sm" variant="outline" pendingLabel="Saving…">Save</app-submit>
                    </app-action-form>
                    <div class="mt-2 flex items-start gap-2">
                      <app-move-buttons list="images" [id]="img.id" [first]="i === 0" [last]="last" />
                      <app-delete-button list="images" [id]="img.id" [name]="img.caption || img.alt" />
                    </div>
                  </li>
                }
              </ul>
            </app-panel>
          }
        </div>

        <div class="mt-8 grid gap-6 xl:grid-cols-[2fr_1fr]">
          <app-panel heading="Add a photo to an album">
            <app-action-form action="admin/save-image" [resetOnSuccess]="true" formClass="block space-y-4">
              <app-select-field idPrefix="new-" name="albumId" label="Album" [options]="albumOptions()" />
              <app-media-picker [media]="r.data.media" name="src" />
              <div class="grid gap-4 md:grid-cols-2">
                <app-field idPrefix="new-" name="caption" label="Caption" [maxLength]="200" />
                <app-field idPrefix="new-" name="alt" label="Alt text" [required]="true" [maxLength]="200" />
              </div>
              <app-submit pendingLabel="Adding…">Add photo</app-submit>
            </app-action-form>
            <p class="mt-3 text-xs text-muted-foreground">To add new photographs, upload them first in the Media library (Cloudinary).</p>
          </app-panel>
          <app-panel heading="Create an album">
            <app-action-form action="admin/save-album" [resetOnSuccess]="true" formClass="block space-y-4">
              <app-field idPrefix="album-" name="title" label="Album name" [required]="true" [maxLength]="80" />
              <app-field idPrefix="album-" name="category" label="Category" [required]="true" [maxLength]="60" placeholder="e.g. Events" />
              <app-field idPrefix="album-" name="description" label="Description" [textarea]="true" [rows]="3" [maxLength]="400" />
              <app-submit pendingLabel="Creating…">Create album</app-submit>
            </app-action-form>
          </app-panel>
        </div>
      } @else {
        <app-no-access what="this page" />
      }
    } @else {
      <p class="text-muted-foreground">Loading…</p>
    }
  `,
})
export class AdminGalleryPage {
  protected readonly view = inject(AdminData).view('content');
  protected readonly albums = computed(() => {
    const r = this.view.value();
    if (!r?.ok) return [];
    return [...r.data.albums]
      .sort((a, b) => a.order - b.order)
      .map((a) => ({ ...a, imgs: r.data.images.filter((i) => i.albumId === a.id).sort((x, y) => x.order - y.order) }));
  });
  protected readonly albumOptions = computed(() => this.albums().map((a) => ({ value: a.id, label: a.title })));
}

/* ════════════ Media library + Cloudinary upload ════════════ */

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB
const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];

/**
 * Signed, direct-to-Cloudinary upload (ported from CloudinaryUpload.tsx):
 * 1. ask our server for a signature (permission-checked, secret never leaves the server)
 * 2. browser uploads the file straight to Cloudinary (stored as-is, no face blurring)
 * 3. our server records the public ID / URL / alt text
 */
@Component({
  selector: 'app-cloudinary-upload',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form (submit)="upload($event)" class="space-y-4">
      @if (!configured()) {
        <p class="rounded-lg bg-gold-300/30 px-3 py-2 text-sm text-leaf-950">
          Prototype: Cloudinary credentials aren’t configured, so uploads are disabled. Add <code>CLOUDINARY_*</code> values from the foundation’s own Cloudinary account to <code>.env.local</code> to enable them.
        </p>
      }
      <div class="grid gap-4 sm:grid-cols-2">
        <div class="space-y-1.5">
          <label for="up-file" [class]="label">Image file (JPG, PNG, WebP, AVIF · max 10 MB)</label>
          <input id="up-file" name="file" type="file" [accept]="types" [disabled]="!configured()" [class]="input" />
        </div>
        <div class="space-y-1.5">
          <label for="up-alt" [class]="label">Alt text (describe the image)</label>
          <input id="up-alt" name="alt" maxlength="200" placeholder="e.g. Students at a career guidance session in Patna" [disabled]="!configured()" [class]="input" />
        </div>
      </div>
      <button type="submit" [disabled]="!configured() || busy()" [class]="submitCls">{{ busy() ? 'Uploading…' : 'Upload to Cloudinary' }}</button>
      @if (error() || state()) {
        <p role="status" [class]="'rounded-lg px-3 py-2 text-sm ' + (error() || !state()?.ok ? 'bg-red-50 text-red-800' : 'bg-leaf-50 text-leaf-800')">{{ error() || state()?.message }}</p>
      }
      @if (preview() && !error()) {
        <figure class="rounded-lg border p-3">
          <img [src]="preview()!" alt="Uploaded image as stored" class="h-40 w-auto rounded-md object-contain" />
        </figure>
      }
    </form>
  `,
})
export class CloudinaryUpload {
  readonly configured = input(false);
  private readonly http = inject(HttpClient);
  private readonly api = inject(Api);
  private readonly data = inject(AdminData);
  protected readonly label = LABEL;
  protected readonly input = INPUT;
  protected readonly types = TYPES.join(',');
  protected readonly submitCls = btn();
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly state = signal<ActionResult>(null);
  protected readonly preview = signal<string | null>(null);

  protected async upload(e: Event) {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const fd = new FormData(form);
    this.error.set('');
    this.state.set(null);
    this.preview.set(null);
    const file = fd.get('file');
    const alt = String(fd.get('alt') ?? '').trim();
    if (!(file instanceof File) || file.size === 0) return this.error.set('Please choose an image.');
    if (!TYPES.includes(file.type)) return this.error.set('Only JPG, PNG, WebP or AVIF images are allowed.');
    if (file.size > MAX_BYTES) return this.error.set('Images must be 10 MB or smaller.');
    if (!alt) return this.error.set('Please add alt text describing the image.');

    this.busy.set(true);
    try {
      type Sig = { cloudName: string; apiKey: string; timestamp: number; signature: string; folder: string; allowedFormats: string };
      const sig = await firstValueFrom(this.http.post<Sig>('/api/admin/cloudinary-sign', {})).catch((err) => {
        throw new Error(err?.error?.error ?? 'Could not start upload.');
      });
      const body = new FormData();
      body.append('file', file);
      body.append('api_key', sig.apiKey);
      body.append('timestamp', String(sig.timestamp));
      body.append('signature', sig.signature);
      body.append('folder', sig.folder);
      body.append('allowed_formats', sig.allowedFormats);
      const res = await fetch(`https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`, { method: 'POST', body });
      const out = await res.json();
      if (!res.ok) throw new Error(out.error?.message ?? 'Upload failed.');
      this.preview.set(out.secure_url);
      const reg = await this.api.action('admin', 'register-media', { src: out.secure_url, publicId: out.public_id, alt, blurred: '0' });
      this.state.set(reg);
      if (reg?.ok) {
        form.reset();
        this.data.changed();
      }
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      this.busy.set(false);
    }
  }
}

@Component({
  selector: 'app-admin-media',
  imports: [PageTitle, Panel, CloudinaryUpload, NoAccess],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-title heading="Media library"
      lead="All images used on the website. New images are uploaded to the foundation's Cloudinary account; only the image address, public ID and alt text are stored in the database." />
    @if (view.value(); as r) {
      @if (r.ok) {
        <app-panel heading="Upload an image" extra="mb-6"><app-cloudinary-upload [configured]="r.data.cloudinaryConfigured" /></app-panel>
        <app-panel [heading]="'Images (' + r.data.media.length + ')'">
          <ul class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            @for (m of r.data.media; track m.id) {
              <li class="overflow-hidden rounded-xl border">
                <div class="relative aspect-[4/3] bg-sand"><img [src]="m.src" [alt]="m.alt" loading="lazy" class="absolute inset-0 h-full w-full object-cover" /></div>
                <div class="space-y-1 p-3 text-sm">
                  <p class="font-medium text-leaf-950">{{ m.alt }}</p>
                  <p class="break-all text-xs text-muted-foreground">{{ m.publicId ?? m.src }}</p>
                  <p class="text-xs">
                    <span [class]="'rounded-full px-2 py-0.5 font-semibold ' + (m.source === 'upload' ? 'bg-leaf-50 text-leaf-700' : 'bg-sand text-ink/70')">{{ m.source === 'upload' ? 'Cloudinary' : 'From current website' }}</span>
                  </p>
                  @if (m.note) {
                    <p class="text-xs text-violet-700">⚑ {{ m.note }}</p>
                  }
                </div>
              </li>
            }
          </ul>
        </app-panel>
      } @else {
        <app-no-access what="this page" />
      }
    } @else {
      <p class="text-muted-foreground">Loading…</p>
    }
  `,
})
export class AdminMediaPage {
  protected readonly view = inject(AdminData).view('content');
}
