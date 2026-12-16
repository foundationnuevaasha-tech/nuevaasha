import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Media, Slide } from '../../../shared/types';
import { HeroCarousel } from '../../ui/hero-carousel';
import { AdminData } from '../admin-data';
import { ActionForm, SubmitButton } from '../ui/action-form';
import { BODY_HINT, btn, Field, INPUT, LABEL, NoAccess, PageTitle, Panel, SelectField, StatusBadge, TEXTAREA } from '../ui/admin-ui';
import { ContentTable, DeleteButton, EnableToggle, MediaPicker, MoveButtons, PublishToggle, type ContentRow } from '../ui/controls';
import { Lucide } from '../ui/lucide';

const LOADING = `<p class="text-muted-foreground">Loading…</p>`;

/* ════════════ Homepage & carousel ════════════ */

@Component({
  selector: 'app-admin-homepage',
  imports: [RouterLink, Lucide, PageTitle, Panel, StatusBadge, MoveButtons, EnableToggle, PublishToggle, DeleteButton, HeroCarousel, NoAccess, ActionForm, SubmitButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-title heading="Homepage & carousel" lead="Manage the slides at the top of the homepage and choose which homepage sections are shown, and in what order.">
      <a actions routerLink="/admin/homepage/slides/new" [class]="btnPrimary"><app-lucide name="plus" /> Add slide</a>
    </app-page-title>
    @if (view.value(); as r) {
      @if (r.ok) {
        <app-panel [heading]="'Carousel slides (' + live().length + ' live)'">
          <ul class="divide-y">
            @for (s of slides(); track s.id; let i = $index; let last = $last) {
              <li class="flex flex-col gap-4 py-4 md:flex-row md:items-center">
                <div class="relative h-20 w-36 shrink-0 overflow-hidden rounded-lg bg-sand">
                  <img [src]="s.image" [alt]="s.alt" class="absolute inset-0 h-full w-full object-cover" />
                  <span class="absolute left-1.5 top-1.5 rounded bg-black/60 px-1.5 text-xs font-bold text-white">{{ i + 1 }}</span>
                </div>
                <div class="min-w-0 flex-1">
                  <p class="font-semibold text-leaf-950">{{ s.heading }}</p>
                  <p class="line-clamp-1 text-sm text-muted-foreground">{{ s.description }}</p>
                  <div class="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                    <app-status-badge [status]="s.status" />
                    @if (!s.enabled) {
                      <app-status-badge status="disabled" />
                    }
                    @if (s.ctaLabel) {
                      <span class="text-muted-foreground">Button: “{{ s.ctaLabel }}” → {{ s.ctaHref }}</span>
                    }
                  </div>
                </div>
                <div class="flex flex-wrap items-start gap-2">
                  <app-move-buttons list="slides" [id]="s.id" [first]="i === 0" [last]="last" />
                  <app-enable-toggle list="slides" [id]="s.id" [enabled]="s.enabled" />
                  <app-publish-toggle list="slides" [id]="s.id" [published]="s.status === 'published'" />
                  <a [routerLink]="['/admin/homepage/slides', s.id]" [class]="btnOutline"><app-lucide name="pencil" [size]="14" /> Edit</a>
                  <app-delete-button list="slides" [id]="s.id" [name]="s.heading" />
                </div>
              </li>
            }
          </ul>
        </app-panel>

        <app-panel heading="Live preview (what visitors see now)" extra="mt-6">
          @if (live().length) {
            <div class="overflow-hidden rounded-xl"><app-hero-carousel [slides]="live()" [preview]="true" /></div>
          } @else {
            <p class="text-sm text-muted-foreground">No live slides. Publish and enable at least one slide.</p>
          }
        </app-panel>

        <app-panel heading="Impact numbers (current vs. target)" extra="mt-6">
          <p class="mb-4 text-sm text-muted-foreground">
            Shown in the “Flagship programme &amp; impact” section. Write numbers the way they should appear, e.g. <strong>40</strong>, <strong>95%</strong>, <strong>21+</strong>.
            Leave <em>Current</em> empty to show only the target.
          </p>
          <app-action-form action="admin/save-impact-stats" formClass="block space-y-4">
            <div class="grid gap-4 md:grid-cols-2">
              @for (s of r.data.impactStats; track s.id; let i = $index) {
                <fieldset class="space-y-3 rounded-xl border bg-sand/30 p-4">
                  <legend class="px-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">Card {{ i + 1 }}</legend>
                  <div class="space-y-1.5">
                    <label [for]="'label_' + i" [class]="label">Title</label>
                    <input [id]="'label_' + i" [name]="'label_' + i" required maxlength="40" [class]="inputCls" [value]="s.label" />
                  </div>
                  <div class="grid grid-cols-2 gap-3">
                    <div class="space-y-1.5">
                      <label [for]="'current_' + i" [class]="label">Current</label>
                      <input [id]="'current_' + i" [name]="'current_' + i" maxlength="12" [class]="inputCls" [value]="s.current" placeholder="e.g. 40, 70% or In progress" />
                    </div>
                    <div class="space-y-1.5">
                      <label [for]="'target_' + i" [class]="label">Target *</label>
                      <input [id]="'target_' + i" [name]="'target_' + i" required maxlength="12" [class]="inputCls" [value]="s.target" />
                    </div>
                  </div>
                  <div class="space-y-1.5">
                    <label [for]="'note_' + i" [class]="label">Note under the number</label>
                    <input [id]="'note_' + i" [name]="'note_' + i" maxlength="80" [class]="inputCls" [value]="s.note" />
                  </div>
                </fieldset>
              }
            </div>
            <app-submit pendingLabel="Saving…">Save impact numbers</app-submit>
          </app-action-form>
        </app-panel>

        <app-panel heading="Homepage sections" extra="mt-6">
          <p class="mb-4 text-sm text-muted-foreground">The carousel always appears first. Use the arrows to reorder the sections below it, or disable a section to hide it.</p>
          <ul class="divide-y">
            @for (s of r.data.homeSections; track s.key; let i = $index; let last = $last) {
              <li class="flex items-center justify-between gap-4 py-3">
                <span class="flex items-center gap-3">
                  <span class="w-6 text-right text-sm text-muted-foreground">{{ i + 1 }}</span>
                  <span [class]="'font-medium ' + (s.enabled ? 'text-leaf-950' : 'text-muted-foreground line-through')">{{ s.label }}</span>
                </span>
                <span class="flex items-center gap-2">
                  <app-move-buttons list="homeSections" [id]="s.key" [first]="i === 0" [last]="last" />
                  <app-enable-toggle list="homeSections" [id]="s.key" [enabled]="s.enabled" />
                </span>
              </li>
            }
          </ul>
        </app-panel>
      } @else {
        <app-no-access what="this page" />
      }
    } @else {
      ${LOADING}
    }
  `,
})
export class AdminHomepagePage {
  protected readonly view = inject(AdminData).view('content');
  protected readonly label = LABEL;
  protected readonly inputCls = INPUT;
  protected readonly btnPrimary = btn();
  protected readonly btnOutline = btn('outline', 'sm');
  protected readonly slides = computed(() => {
    const r = this.view.value();
    return r?.ok ? [...r.data.slides].sort((a, b) => a.order - b.order) : [];
  });
  protected readonly live = computed(() => this.slides().filter((s) => s.enabled && s.status === 'published'));
}

@Component({
  selector: 'app-admin-slide',
  imports: [RouterLink, PageTitle, ActionForm, SubmitButton, MediaPicker, HeroCarousel, NoAccess],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a routerLink="/admin/homepage" class="text-sm font-semibold text-leaf-700 hover:underline">← Homepage &amp; carousel</a>
    @if (view.value(); as r) {
      @if (!r.ok) {
        <app-no-access what="this page" />
      } @else if (id() !== 'new' && !slide()) {
        <p class="mt-6 rounded-2xl border bg-white p-6 text-muted-foreground">This slide doesn’t exist.</p>
      } @else {
        <app-page-title [heading]="slide() ? 'Edit slide' : 'New slide'" lead="Changes appear in the preview as you type. Save as a draft, or save and publish." />
        <div class="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <app-action-form action="admin/save-slide" [hidden]="slide() ? { id: slide()!.id } : {}" formClass="space-y-5 rounded-2xl border bg-white p-5 sm:p-6 block">
            <div class="space-y-1.5">
              <label for="heading" [class]="label">Heading *</label>
              <input id="heading" name="heading" required maxlength="120" [class]="inputCls" [value]="v().heading" (input)="set('heading', $event)" />
            </div>
            <div class="space-y-1.5">
              <label for="description" [class]="label">Description</label>
              <textarea id="description" name="description" maxlength="300" rows="3" [class]="textareaCls" [value]="v().description" (input)="set('description', $event)"></textarea>
              <p class="text-xs text-muted-foreground">{{ v().description.length }}/300 characters</p>
            </div>
            <div class="space-y-1.5">
              <span [class]="label">Image *</span>
              <app-media-picker [media]="r.data.media" [value]="v().image" (picked)="pickImage($event)" />
            </div>
            <div class="space-y-1.5">
              <label for="alt" [class]="label">Image description (alt text) *</label>
              <input id="alt" name="alt" required maxlength="200" [class]="inputCls" [value]="v().alt" (input)="set('alt', $event)" />
              <p class="text-xs text-muted-foreground">Read aloud to visitors who use screen readers.</p>
            </div>
            <div class="grid gap-4 sm:grid-cols-2">
              <div class="space-y-1.5">
                <label for="ctaLabel" [class]="label">Button text (optional)</label>
                <input id="ctaLabel" name="ctaLabel" maxlength="40" [class]="inputCls" [value]="v().ctaLabel" (input)="set('ctaLabel', $event)" placeholder="e.g. Donate Now" />
              </div>
              <div class="space-y-1.5">
                <label for="ctaHref" [class]="label">Button link</label>
                <input id="ctaHref" name="ctaHref" maxlength="300" [class]="inputCls" [value]="v().ctaHref" (input)="set('ctaHref', $event)" placeholder="/donate or https://…" />
              </div>
            </div>
            <label class="flex items-center gap-2 text-sm">
              <input type="checkbox" name="publish" class="h-4 w-4 accent-leaf-600" [checked]="slide()?.status === 'published'" /> Publish this slide (requires publishing permission)
            </label>
            <div class="flex items-center gap-3"><app-submit pendingLabel="Saving…">Save slide</app-submit></div>
          </app-action-form>

          <div class="space-y-2 xl:sticky xl:top-24 xl:self-start">
            <p class="text-sm font-semibold text-muted-foreground">Preview</p>
            <div class="overflow-hidden rounded-2xl border">
              <app-hero-carousel [preview]="true"
                [slides]="[{ id: 'preview', heading: v().heading || 'Slide heading', description: v().description, image: v().image, alt: v().alt, ctaLabel: v().ctaLabel, ctaHref: v().ctaHref || '#' }]" />
            </div>
          </div>
        </div>
      }
    } @else {
      ${LOADING}
    }
  `,
})
export class AdminSlidePage {
  readonly id = input.required<string>();
  protected readonly view = inject(AdminData).view('content');
  protected readonly label = LABEL;
  protected readonly inputCls = INPUT;
  protected readonly textareaCls = TEXTAREA;
  protected readonly slide = computed<Slide | null>(() => {
    const r = this.view.value();
    return r?.ok ? (r.data.slides.find((s) => s.id === this.id()) ?? null) : null;
  });
  private readonly edits = signal<Partial<Record<'heading' | 'description' | 'image' | 'alt' | 'ctaLabel' | 'ctaHref', string>>>({});
  /** Live values for the preview: saved slide (or first image) overlaid with what's been typed. */
  protected readonly v = computed(() => {
    const r = this.view.value();
    const media = r?.ok ? r.data.media : [];
    const s = this.slide();
    return {
      heading: s?.heading ?? '',
      description: s?.description ?? '',
      image: s?.image ?? media[0]?.src ?? '',
      alt: s?.alt ?? media[0]?.alt ?? '',
      ctaLabel: s?.ctaLabel ?? '',
      ctaHref: s?.ctaHref ?? '',
      ...this.edits(),
    };
  });
  protected set(k: 'heading' | 'description' | 'alt' | 'ctaLabel' | 'ctaHref', e: Event) {
    const value = (e.target as HTMLInputElement).value;
    this.edits.update((x) => ({ ...x, [k]: value }));
  }
  protected pickImage(m: Media | null) {
    if (m) this.edits.update((x) => ({ ...x, image: m.src, alt: m.alt }));
  }
}

/* ════════════ Projects ════════════ */

@Component({
  selector: 'app-admin-projects',
  imports: [RouterLink, Lucide, PageTitle, ContentTable, NoAccess],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-title heading="Projects" lead="Programmes shown on the Projects page, in the menu and on the homepage. Use the arrows to change their order.">
      <a actions routerLink="/admin/projects/new" [class]="btnPrimary"><app-lucide name="plus" /> Add project</a>
    </app-page-title>
    @if (view.value(); as r) {
      @if (r.ok) {
        <app-content-table list="projects" [orderable]="true" [rows]="rows()" />
      } @else {
        <app-no-access what="this page" />
      }
    } @else {
      ${LOADING}
    }
  `,
})
export class AdminProjectsPage {
  protected readonly view = inject(AdminData).view('content');
  protected readonly btnPrimary = btn();
  protected readonly rows = computed<ContentRow[]>(() => {
    const r = this.view.value();
    if (!r?.ok) return [];
    return [...r.data.projects]
      .sort((a, b) => a.order - b.order)
      .map((p) => ({
        id: p.id,
        title: p.title,
        image: p.image,
        meta: `${p.category} · ${p.location || '—'} · ${p.projectStatus}`,
        status: p.status,
        publicHref: `/projects/${p.slug}`,
        editHref: `/admin/projects/${p.id}`,
      }));
  });
}

@Component({
  selector: 'app-admin-project',
  imports: [RouterLink, PageTitle, Panel, Field, SelectField, ActionForm, SubmitButton, MediaPicker, NoAccess],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a routerLink="/admin/projects" class="text-sm font-semibold text-leaf-700 hover:underline">← Projects</a>
    @if (view.value(); as r) {
      @if (!r.ok) {
        <app-no-access what="this page" />
      } @else if (id() !== 'new' && !p()) {
        <p class="mt-6 rounded-2xl border bg-white p-6 text-muted-foreground">This project doesn’t exist.</p>
      } @else {
        <app-page-title [heading]="p() ? 'Edit: ' + p()!.shortName : 'New project'" [lead]="p() ? 'Public URL: /projects/' + p()!.slug : 'New projects are saved as drafts.'" />
        <app-action-form action="admin/save-project" [hidden]="p() ? { id: p()!.id } : {}" [resetOnSuccess]="!p()" formClass="block space-y-6">
          <app-panel heading="Basics">
            <div class="grid gap-4 md:grid-cols-2">
              <app-field name="title" label="Project title" [required]="true" [maxLength]="150" [value]="p()?.title" />
              <app-field name="shortName" label="Short name (menu & cards)" [required]="true" [maxLength]="60" [value]="p()?.shortName" />
              <app-field name="slug" label="URL slug" [maxLength]="80" [value]="p()?.slug" hint="Lowercase words separated by hyphens. Leave empty to create from the title." />
              <app-field name="category" label="Category" [required]="true" [maxLength]="60" [value]="p()?.category" placeholder="e.g. Scholarships" />
              <app-field name="location" label="Location" [maxLength]="100" [value]="p()?.location" placeholder="e.g. Patna, Bihar" />
              <app-select-field name="projectStatus" label="Project status" [value]="p()?.projectStatus ?? 'ongoing'"
                [options]="[{ value: 'ongoing', label: 'Ongoing' }, { value: 'completed', label: 'Completed' }, { value: 'planned', label: 'Planned' }]" />
              <app-field name="summary" label="Summary (cards)" [required]="true" [textarea]="true" [rows]="2" [maxLength]="300" [value]="p()?.summary" extra="md:col-span-2" />
              <app-field name="subtitle" label="Page subtitle" [textarea]="true" [rows]="2" [maxLength]="300" [value]="p()?.subtitle" extra="md:col-span-2" />
            </div>
          </app-panel>
          <app-panel heading="Featured photograph"><app-media-picker [media]="r.data.media" [value]="p()?.image" /></app-panel>
          <app-panel heading="Details">
            <div class="grid gap-4 md:grid-cols-2">
              <app-field name="introTitle" label="Introduction heading" [maxLength]="150" [value]="p()?.intro?.title" />
              <app-field name="introBody" label="Introduction text" [textarea]="true" [rows]="3" [maxLength]="1000" [value]="p()?.intro?.body" />
              <app-field name="activities" label="Activities (one per line)" [textarea]="true" [rows]="5" [value]="p()?.activities?.join('\n')" />
              <app-field name="outcomes" label="Outcomes (one per line)" [textarea]="true" [rows]="5" [value]="p()?.outcomes?.join('\n')" />
            </div>
            @if (p() && p()!.features.length > 0) {
              <p class="mt-3 text-xs text-muted-foreground">This project also has {{ p()!.features.length }} feature cards (editable in Phase 5).</p>
            }
          </app-panel>
          <app-panel heading="Search engines (SEO)">
            <div class="grid gap-4 md:grid-cols-2">
              <app-field name="seoTitle" label="SEO title" [maxLength]="70" [value]="p()?.seoTitle" hint="Up to 70 characters." />
              <app-field name="seoDescription" label="SEO description" [maxLength]="170" [value]="p()?.seoDescription" hint="Up to 170 characters." />
            </div>
          </app-panel>
          <app-submit pendingLabel="Saving…">Save project</app-submit>
        </app-action-form>
      }
    } @else {
      ${LOADING}
    }
  `,
})
export class AdminProjectPage {
  readonly id = input.required<string>();
  protected readonly view = inject(AdminData).view('content');
  protected readonly p = computed(() => {
    const r = this.view.value();
    return r?.ok ? (r.data.projects.find((x) => x.id === this.id()) ?? null) : null;
  });
}

/* ════════════ Blog ════════════ */

const CATEGORIES = ['Projects', 'Activities', 'Events', 'Achievements', 'Community programmes', 'Educational initiatives', 'Scholarship updates', 'Field activities'];

@Component({
  selector: 'app-admin-blog',
  imports: [RouterLink, Lucide, PageTitle, ContentTable, NoAccess],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (view.value(); as r) {
      @if (r.ok) {
        <app-page-title heading="Blog & monthly updates" [lead]="'Publish monthly project updates, events and achievements. Categories in use: ' + categories() + '.'">
          <a actions routerLink="/admin/blog/new" [class]="btnPrimary"><app-lucide name="plus" /> New post</a>
        </app-page-title>
        <app-content-table list="posts" [rows]="rows()" />
      } @else {
        <app-no-access what="this page" />
      }
    } @else {
      ${LOADING}
    }
  `,
})
export class AdminBlogPage {
  protected readonly view = inject(AdminData).view('content');
  protected readonly btnPrimary = btn();
  protected readonly categories = computed(() => {
    const r = this.view.value();
    return r?.ok ? [...new Set(r.data.posts.map((p) => p.category))].join(', ') : '';
  });
  protected readonly rows = computed<ContentRow[]>(() => {
    const r = this.view.value();
    if (!r?.ok) return [];
    return [...r.data.posts]
      .sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))
      .map((p) => ({
        id: p.id,
        title: p.title,
        image: p.image,
        meta: `${p.category} · by ${p.author}${p.undated ? ' · migrated from old site (no date)' : ''}`,
        status: p.status,
        publishedAt: p.undated ? undefined : p.publishedAt,
        publicHref: `/blog/${p.slug}`,
        editHref: `/admin/blog/${p.id}`,
      }));
  });
}

@Component({
  selector: 'app-admin-post',
  imports: [RouterLink, PageTitle, Panel, Field, SelectField, ActionForm, SubmitButton, MediaPicker, NoAccess],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a routerLink="/admin/blog" class="text-sm font-semibold text-leaf-700 hover:underline">← Blog &amp; updates</a>
    @if (view.value(); as r) {
      @if (!r.ok) {
        <app-no-access what="this page" />
      } @else if (id() !== 'new' && !p()) {
        <p class="mt-6 rounded-2xl border bg-white p-6 text-muted-foreground">This post doesn’t exist.</p>
      } @else {
        <app-page-title [heading]="p() ? 'Edit post' : 'New post'" [lead]="p() ? 'Public URL: /blog/' + p()!.slug : 'Save as a draft, or tick “Publish” to make it live.'" />
        <app-action-form action="admin/save-post" [hidden]="p() ? { id: p()!.id } : {}" [resetOnSuccess]="!p()" formClass="block space-y-6">
          <app-panel heading="Post">
            <div class="grid gap-4 md:grid-cols-2">
              <app-field name="title" label="Title" [required]="true" [maxLength]="150" [value]="p()?.title" extra="md:col-span-2" />
              <app-field name="slug" label="URL slug" [maxLength]="80" [value]="p()?.slug" hint="Leave empty to create from the title." />
              <app-select-field name="category" label="Category" [value]="p()?.category ?? 'Projects'" [options]="cats()" />
              <app-field name="author" label="Author" [required]="true" [maxLength]="80" [value]="p()?.author ?? 'Nueva Asha Foundation'" />
              <app-field name="publishedAt" label="Publication date" type="date" [required]="true" [value]="date()" />
              <app-field name="excerpt" label="Excerpt (shown on cards)" [required]="true" [textarea]="true" [rows]="2" [maxLength]="400" [value]="p()?.excerpt" extra="md:col-span-2" />
              <app-field name="body" label="Content" [required]="true" [textarea]="true" [rows]="14" [value]="p()?.body" [hint]="bodyHint" extra="md:col-span-2" />
            </div>
          </app-panel>
          <app-panel heading="Featured image"><app-media-picker [media]="r.data.media" [value]="p()?.image" /></app-panel>
          <app-panel heading="Search engines (SEO)">
            <div class="grid gap-4 md:grid-cols-2">
              <app-field name="seoTitle" label="SEO title" [maxLength]="70" [value]="p()?.seoTitle" />
              <app-field name="seoDescription" label="SEO description" [maxLength]="170" [value]="p()?.seoDescription" />
            </div>
          </app-panel>
          <div class="flex flex-wrap items-center gap-4">
            <label class="flex items-center gap-2 text-sm">
              <input type="checkbox" name="publish" class="h-4 w-4 accent-leaf-600" [checked]="p()?.status === 'published'" /> Publish (requires publishing permission)
            </label>
            <app-submit pendingLabel="Saving…">Save post</app-submit>
          </div>
        </app-action-form>
      }
    } @else {
      ${LOADING}
    }
  `,
})
export class AdminPostPage {
  readonly id = input.required<string>();
  protected readonly view = inject(AdminData).view('content');
  protected readonly bodyHint = BODY_HINT;
  protected readonly p = computed(() => {
    const r = this.view.value();
    return r?.ok ? (r.data.posts.find((x) => x.id === this.id()) ?? null) : null;
  });
  protected readonly cats = computed(() => {
    const r = this.view.value();
    const used = r?.ok ? r.data.posts.map((x) => x.category) : [];
    return [...new Set([...CATEGORIES, ...used])].map((c) => ({ value: c, label: c }));
  });
  protected readonly date = computed(() => (this.p()?.publishedAt ?? '2026-11-19').slice(0, 10));
}

/* ════════════ Stories ════════════ */

@Component({
  selector: 'app-admin-stories',
  imports: [RouterLink, Lucide, PageTitle, ContentTable, NoAccess],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-title heading="Stories"
      lead="Beneficiary stories, field stories and community experiences. A story can be published, or added to a newsletter edition, only after written consent and the author's approval of the final text are recorded.">
      <a actions routerLink="/admin/stories/new" [class]="btnPrimary"><app-lucide name="plus" /> Add story</a>
    </app-page-title>
    @if (view.value(); as r) {
      @if (r.ok) {
        <app-content-table list="stories" [rows]="rows()" />
      } @else {
        <app-no-access what="this page" />
      }
    } @else {
      ${LOADING}
    }
  `,
})
export class AdminStoriesPage {
  protected readonly view = inject(AdminData).view('content');
  protected readonly btnPrimary = btn();
  protected readonly rows = computed<ContentRow[]>(() => {
    const r = this.view.value();
    if (!r?.ok) return [];
    return r.data.stories.map((s) => ({
      id: s.id,
      title: s.title,
      image: s.image,
      sample: s.sample,
      meta: `${s.kind} · consent ${s.consentRecorded ? 'recorded ✓' : 'not recorded'} · author approval ${s.authorApproved ? '✓' : 'pending'}`,
      status: s.status,
      publicHref: `/stories/${s.slug}`,
      editHref: `/admin/stories/${s.id}`,
    }));
  });
}

@Component({
  selector: 'app-admin-story',
  imports: [RouterLink, PageTitle, Panel, Field, SelectField, ActionForm, SubmitButton, MediaPicker, NoAccess],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a routerLink="/admin/stories" class="text-sm font-semibold text-leaf-700 hover:underline">← Stories</a>
    @if (view.value(); as r) {
      @if (!r.ok) {
        <app-no-access what="this page" />
      } @else if (id() !== 'new' && !s()) {
        <p class="mt-6 rounded-2xl border bg-white p-6 text-muted-foreground">This story doesn’t exist.</p>
      } @else {
        <app-page-title [heading]="s() ? 'Edit story' : 'New story'" lead="New stories are saved as drafts; publish them from the list." />
        <app-action-form action="admin/save-story" [hidden]="s() ? { id: s()!.id } : {}" [resetOnSuccess]="!s()" formClass="block space-y-6">
          <app-panel heading="Story">
            <div class="grid gap-4 md:grid-cols-2">
              <app-field name="title" label="Title" [required]="true" [maxLength]="150" [value]="s()?.title" />
              <app-select-field name="kind" label="Type" [value]="s()?.kind ?? 'Beneficiary story'" [options]="kinds" />
              <app-field name="slug" label="URL slug" [maxLength]="80" [value]="s()?.slug" hint="Leave empty to create from the title." />
              <app-field name="excerpt" label="Short summary" [required]="true" [textarea]="true" [rows]="2" [maxLength]="400" [value]="s()?.excerpt" />
              <app-field name="body" label="Story" [required]="true" [textarea]="true" [rows]="12" [value]="s()?.body" [hint]="bodyHint" extra="md:col-span-2" />
            </div>
          </app-panel>
          <app-panel heading="Main photograph"><app-media-picker [media]="r.data.media" [value]="s()?.image" /></app-panel>
          <app-panel heading="Consent & approval">
            <p class="mb-4 text-sm text-muted-foreground">Both are required before the story can be published on the website or included in a newsletter.</p>
            <div class="space-y-4">
              <label class="flex items-start gap-3 text-sm">
                <input type="checkbox" name="consentRecorded" [checked]="!!s()?.consentRecorded" class="mt-0.5 h-4 w-4 accent-leaf-600" />
                <span>
                  Written consent has been obtained from the person featured (and their guardian, if under 18) to publish this story, their name, family details and any identifiable photographs.
                  <span class="block text-muted-foreground">Keep the signed consent form on file. In Phase 5 the form itself can be attached here.</span>
                </span>
              </label>
              <label class="flex items-start gap-3 text-sm">
                <input type="checkbox" name="authorApproved" [checked]="!!s()?.authorApproved" class="mt-0.5 h-4 w-4 accent-leaf-600" />
                <span>
                  The author has read this final text and approved it.
                  <span class="block text-muted-foreground">Stories are often typed up and lightly edited from a handwritten or spoken account. Check names, places and dates with the author before ticking this.</span>
                </span>
              </label>
            </div>
          </app-panel>
          <app-submit pendingLabel="Saving…">Save story</app-submit>
        </app-action-form>
      }
    } @else {
      ${LOADING}
    }
  `,
})
export class AdminStoryPage {
  readonly id = input.required<string>();
  protected readonly view = inject(AdminData).view('content');
  protected readonly bodyHint = BODY_HINT;
  protected readonly kinds = ['Beneficiary story', 'Field story', 'Education success', 'Community experience'].map((k) => ({ value: k, label: k }));
  protected readonly s = computed(() => {
    const r = this.view.value();
    return r?.ok ? (r.data.stories.find((x) => x.id === this.id()) ?? null) : null;
  });
}
