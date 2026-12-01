import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/* ── shadcn/ui class recipes (same classes as components/ui/*.tsx in the Next.js app) ── */

type Variant = 'default' | 'outline' | 'secondary' | 'ghost' | 'destructive' | 'link';
type Size = 'default' | 'xs' | 'sm' | 'lg' | 'icon' | 'icon-xs' | 'icon-sm' | 'icon-lg';

const BTN_BASE =
  'group/button inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:translate-y-px disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0';
const BTN_VARIANT: Record<Variant, string> = {
  default: 'bg-primary text-primary-foreground hover:bg-primary/80',
  outline: 'border-border bg-background hover:bg-sand hover:text-foreground',
  secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
  ghost: 'hover:bg-sand hover:text-foreground',
  destructive: 'bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20',
  link: 'text-primary underline-offset-4 hover:underline',
};
const BTN_SIZE: Record<Size, string> = {
  default: 'h-8 gap-1.5 px-2.5',
  xs: 'h-6 gap-1 rounded-[min(var(--radius-md),10px)] px-2 text-xs',
  sm: 'h-7 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem]',
  lg: 'h-9 gap-1.5 px-2.5',
  icon: 'size-8',
  'icon-xs': 'size-6 rounded-[min(var(--radius-md),10px)]',
  'icon-sm': 'size-7 rounded-[min(var(--radius-md),12px)]',
  'icon-lg': 'size-9',
};
export const btn = (variant: Variant = 'default', size: Size = 'default', extra = '') => `${BTN_BASE} ${BTN_VARIANT[variant]} ${BTN_SIZE[size]} ${extra}`;
export type BtnVariant = Variant;
export type BtnSize = Size;

export const INPUT =
  'h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm';
export const TEXTAREA =
  'flex field-sizing-content min-h-16 w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm';
export const LABEL = 'flex items-center gap-2 text-sm leading-none font-medium select-none';
export const SELECT = 'h-9 w-full rounded-lg border border-input bg-white px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50';
/* Table recipes (components/ui/table.tsx) */
export const TABLE = 'w-full caption-bottom text-sm';
export const TH = 'h-10 px-2 text-left align-middle font-medium whitespace-nowrap text-foreground';
export const TD = 'p-2 align-middle whitespace-nowrap';
export const TR = 'border-b transition-colors hover:bg-muted/50';

export const fmtDate = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : '—';

export const BODY_HINT = 'Plain text. Leave a blank line between paragraphs. Start a line with “## ” for a heading or “- ” for a bullet point.';

@Component({
  selector: 'app-page-title',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <h1 class="font-display text-3xl text-leaf-950 sm:text-4xl">{{ heading() }}</h1>
        @if (lead()) {
          <p class="mt-2 max-w-3xl text-muted-foreground">{{ lead() }}</p>
        }
      </div>
      <div class="flex shrink-0 flex-wrap gap-2 empty:hidden"><ng-content select="[actions]" /></div>
    </div>
  `,
})
export class PageTitle {
  readonly heading = input.required<string>();
  readonly lead = input<string>();
}

@Component({
  selector: 'app-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <section [class]="'rounded-2xl border bg-white p-5 sm:p-6 ' + extra()">
      @if (heading()) {
        <div class="mb-4 flex items-center justify-between gap-3">
          <h2 class="text-base font-semibold text-leaf-950">{{ heading() }}</h2>
          <ng-content select="[actions]" />
        </div>
      }
      <ng-content />
    </section>
  `,
})
export class Panel {
  readonly heading = input<string>();
  readonly extra = input('');
}

/** Labelled input/textarea. Uncontrolled: `value` is the initial value; the form posts `name`. */
@Component({
  selector: 'app-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': "'block space-y-1.5 ' + extra()" },
  template: `
    <label [for]="id()" [class]="label">
      {{ labelText() }}
      @if (required()) {
        <span class="text-destructive"> *</span>
      }
    </label>
    @if (textarea()) {
      <textarea [id]="id()" [name]="name()" [rows]="rows()" [required]="required()" [attr.maxlength]="maxLength() ?? null" [attr.placeholder]="placeholder() ?? null"
        [attr.aria-describedby]="hint() ? id() + '-h' : null" [class]="textareaCls" [value]="value() ?? ''"></textarea>
    } @else {
      <input [id]="id()" [name]="name()" [type]="type()" [required]="required()" [attr.maxlength]="maxLength() ?? null" [attr.placeholder]="placeholder() ?? null"
        [attr.aria-describedby]="hint() ? id() + '-h' : null" [class]="inputCls" [value]="value() ?? ''" [attr.autocomplete]="type() === 'password' ? 'new-password' : null" />
    }
    @if (hint()) {
      <p [id]="id() + '-h'" class="text-xs text-muted-foreground">{{ hint() }}</p>
    }
  `,
})
export class Field {
  readonly name = input.required<string>();
  readonly labelText = input.required<string>({ alias: 'label' });
  readonly hint = input<string>();
  readonly value = input<string | number | null | undefined>();
  readonly required = input(false);
  readonly maxLength = input<number>();
  readonly type = input('text');
  readonly textarea = input(false);
  readonly rows = input(4);
  readonly placeholder = input<string>();
  readonly extra = input('');
  /** Needed when the same form appears more than once on a page, so element ids stay unique. */
  readonly idPrefix = input('');
  protected readonly id = computed(() => `f-${this.idPrefix()}${this.name().replace(/\W/g, '-')}`);
  protected readonly label = LABEL;
  protected readonly inputCls = INPUT;
  protected readonly textareaCls = TEXTAREA;
}

@Component({
  selector: 'app-select-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block space-y-1.5' },
  template: `
    <label [for]="id()" [class]="label">{{ labelText() }}</label>
    <select [id]="id()" [name]="name()" [class]="select">
      @for (o of options(); track o.value) {
        <option [value]="o.value" [selected]="o.value === value()">{{ o.label }}</option>
      }
    </select>
  `,
})
export class SelectField {
  readonly name = input.required<string>();
  readonly labelText = input.required<string>({ alias: 'label' });
  readonly options = input.required<{ value: string; label: string }[]>();
  readonly value = input<string>();
  readonly idPrefix = input('');
  protected readonly id = computed(() => `f-${this.idPrefix()}${this.name()}`);
  protected readonly label = LABEL;
  protected readonly select = SELECT;
}

@Component({
  selector: 'app-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `<span [class]="'inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ' + cls()">{{ status() }}</span>`,
})
export class StatusBadge {
  readonly status = input.required<string>();
  protected readonly cls = computed(() => {
    const s = this.status();
    return s === 'published' || s === 'subscribed' || s === 'sent'
      ? 'bg-leaf-50 text-leaf-700 ring-leaf-100'
      : s === 'pending' || s === 'new'
        ? 'bg-gold-300/30 text-leaf-950 ring-gold-300'
        : 'bg-sand text-ink/70 ring-black/10';
  });
}

@Component({
  selector: 'app-no-access',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-900" role="alert">
      <p class="font-semibold">You don’t have permission to view {{ what() }}.</p>
      <p class="mt-1 text-sm">The server withheld this data for your role. Ask a Super Admin if you need access.</p>
    </div>
  `,
})
export class NoAccess {
  readonly what = input.required<string>();
}
