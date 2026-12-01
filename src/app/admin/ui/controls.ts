import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Media } from '../../../shared/types';
import { SampleBadge } from '../../ui/section';
import { ActionForm, SubmitButton } from './action-form';
import { btn, fmtDate, StatusBadge } from './admin-ui';
import { Lucide } from './lucide';

export type ListKey = 'slides' | 'projects' | 'posts' | 'stories' | 'partners' | 'images' | 'homeSections' | 'scholarships' | 'issues';

@Component({
  selector: 'app-move-buttons',
  imports: [ActionForm, SubmitButton, Lucide],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex items-start gap-1">
      <app-action-form action="admin/move-item" [hidden]="{ list: list(), id: id(), dir: 'up' }">
        <app-submit variant="outline" size="icon-sm" [disabled]="first()" ariaLabel="Move up"><app-lucide name="arrow-up" [size]="14" /></app-submit>
      </app-action-form>
      <app-action-form action="admin/move-item" [hidden]="{ list: list(), id: id(), dir: 'down' }">
        <app-submit variant="outline" size="icon-sm" [disabled]="last()" ariaLabel="Move down"><app-lucide name="arrow-down" [size]="14" /></app-submit>
      </app-action-form>
    </div>
  `,
})
export class MoveButtons {
  readonly list = input.required<ListKey>();
  readonly id = input.required<string>();
  readonly first = input(false);
  readonly last = input(false);
}

@Component({
  selector: 'app-publish-toggle',
  imports: [ActionForm, SubmitButton, Lucide],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-action-form action="admin/toggle-item" [hidden]="{ list: list(), id: id(), field: 'status' }">
      <app-submit [variant]="published() ? 'outline' : 'default'" size="sm">
        <app-lucide [name]="published() ? 'eye-off' : 'eye'" [size]="14" /> {{ published() ? 'Unpublish' : 'Publish' }}
      </app-submit>
    </app-action-form>
  `,
})
export class PublishToggle {
  readonly list = input.required<ListKey>();
  readonly id = input.required<string>();
  readonly published = input(false);
}

@Component({
  selector: 'app-enable-toggle',
  imports: [ActionForm, SubmitButton, Lucide],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-action-form action="admin/toggle-item" [hidden]="{ list: list(), id: id(), field: 'enabled' }">
      <app-submit variant="outline" size="sm" [pressed]="enabled()">
        <app-lucide name="power" [size]="14" [class]="enabled() ? 'text-leaf-600' : 'text-muted-foreground'" /> {{ enabled() ? 'Enabled' : 'Disabled' }}
      </app-submit>
    </app-action-form>
  `,
})
export class EnableToggle {
  readonly list = input.required<ListKey>();
  readonly id = input.required<string>();
  readonly enabled = input(false);
}

@Component({
  selector: 'app-delete-button',
  imports: [ActionForm, SubmitButton, Lucide],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-action-form action="admin/delete-item" [hidden]="{ list: list(), id: id() }" [confirm]="'Delete “' + name() + '”? This cannot be undone.'">
      <app-submit variant="destructive" size="icon-sm" [ariaLabel]="'Delete ' + name()"><app-lucide name="trash" [size]="14" /></app-submit>
    </app-action-form>
  `,
})
export class DeleteButton {
  readonly list = input.required<ListKey>();
  readonly id = input.required<string>();
  readonly name = input.required<string>();
}

let pickerUid = 0;

/** Choose an image from the media library (ported from MediaPicker.tsx). Submits the chosen `src` under `name`. */
@Component({
  selector: 'app-media-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <fieldset>
      <legend class="sr-only">Choose image</legend>
      <div class="grid max-h-72 grid-cols-3 gap-2 overflow-y-auto rounded-xl border bg-sand/40 p-2 sm:grid-cols-4 lg:grid-cols-5">
        @if (allowNone()) {
          <label [class]="'flex aspect-[4/3] cursor-pointer items-center justify-center rounded-lg border-2 bg-white text-xs font-medium text-muted ' + (current() === '' ? 'border-leaf-600' : 'border-transparent')">
            <input type="radio" [name]="name()" value="" [checked]="current() === ''" (change)="pick(null)" class="sr-only" /> No image
          </label>
        }
        @for (m of media(); track m.id) {
          <label [for]="uid + '-' + m.id" [title]="m.alt"
            [class]="'relative aspect-[4/3] cursor-pointer overflow-hidden rounded-lg border-2 focus-within:ring-2 focus-within:ring-leaf-500 ' + (current() === m.src ? 'border-leaf-600 ring-2 ring-leaf-600/30' : 'border-transparent')">
            <input [id]="uid + '-' + m.id" type="radio" [name]="name()" [value]="m.src" [checked]="current() === m.src" (change)="pick(m)" class="sr-only" />
            <img [src]="m.src" [alt]="m.alt" loading="lazy" class="absolute inset-0 h-full w-full object-cover" />
            @if (current() === m.src) {
              <span class="absolute right-1 top-1 rounded-full bg-leaf-600 px-1.5 text-[10px] font-bold text-white">✓</span>
            }
          </label>
        }
      </div>
    </fieldset>
  `,
})
export class MediaPicker {
  readonly media = input.required<Media[]>();
  readonly name = input('image');
  readonly value = input<string | null | undefined>();
  readonly allowNone = input(false);
  readonly selected = signal<string | null>(null);
  protected readonly uid = `mp${++pickerUid}`;
  protected readonly current = computed(() => this.selected() ?? this.value() ?? (this.allowNone() ? '' : this.media()[0]?.src ?? ''));
  /** Lets a parent mirror the choice (e.g. the slide preview). */
  readonly picked = output<Media | null>();
  protected pick(m: Media | null) {
    this.selected.set(m?.src ?? '');
    this.picked.emit(m);
  }
}

export type ContentRow = { id: string; title: string; image: string; meta: string; status: string; publishedAt?: string | null; sample?: boolean; publicHref: string; editHref: string };

/** Shared list view for projects, posts and stories (ported from ContentTable.tsx). */
@Component({
  selector: 'app-content-table',
  imports: [RouterLink, Lucide, StatusBadge, SampleBadge, MoveButtons, PublishToggle, DeleteButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (rows().length === 0) {
      <p class="rounded-2xl border bg-white p-6 text-muted-foreground">Nothing here yet.</p>
    } @else {
      <ul class="divide-y rounded-2xl border bg-white">
        @for (r of rows(); track r.id; let i = $index; let last = $last) {
          <li class="flex flex-col gap-4 p-4 md:flex-row md:items-center">
            <div class="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-sand"><img [src]="r.image" alt="" class="absolute inset-0 h-full w-full object-cover" /></div>
            <div class="min-w-0 flex-1">
              <p class="flex flex-wrap items-center gap-2 font-semibold text-leaf-950">
                {{ r.title }}
                @if (r.sample) {
                  <app-sample-badge />
                }
              </p>
              <p class="text-sm text-muted-foreground">{{ r.meta }}</p>
              <div class="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                <app-status-badge [status]="r.status" />
                @if (r.publishedAt !== undefined) {
                  <span>Published: {{ fmtDate(r.publishedAt) }}</span>
                }
              </div>
            </div>
            <div class="flex flex-wrap items-start gap-2">
              @if (orderable()) {
                <app-move-buttons [list]="list()" [id]="r.id" [first]="i === 0" [last]="last" />
              }
              <app-publish-toggle [list]="list()" [id]="r.id" [published]="r.status === 'published'" />
              <a [routerLink]="r.editHref" [class]="btnOutline"><app-lucide name="pencil" [size]="14" /> Edit</a>
              @if (r.status === 'published') {
                <a [href]="r.publicHref" target="_blank" [class]="btnGhost" [attr.aria-label]="'View ' + r.title + ' on the website'"><app-lucide name="external-link" [size]="14" /></a>
              }
              <app-delete-button [list]="list()" [id]="r.id" [name]="r.title" />
            </div>
          </li>
        }
      </ul>
    }
  `,
})
export class ContentTable {
  readonly rows = input.required<ContentRow[]>();
  readonly list = input.required<'projects' | 'posts' | 'stories'>();
  readonly orderable = input(false);
  protected readonly fmtDate = fmtDate;
  protected readonly btnOutline = btn('outline', 'sm');
  protected readonly btnGhost = btn('ghost', 'sm');
}
