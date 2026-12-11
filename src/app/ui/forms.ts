import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api, formFields, type ActionResult } from '../core/api';
import { cleanMobile, rules, type Rule } from '../../shared/validation';
import { Icon } from './icon';

let uid = 0;

/** Off-screen field that humans never fill; bots usually do. */
@Component({
  selector: 'app-honeypot',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <div aria-hidden="true" class="absolute -left-[9999px] h-px w-px overflow-hidden">
      <label>Website <input name="website" tabindex="-1" autocomplete="off" /></label>
    </div>
  `,
})
export class Honeypot {}

@Component({
  selector: 'app-form-status',
  imports: [Icon, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div role="status" aria-live="polite" class="min-h-5 text-sm">
      @if (state(); as s) {
        <p [class]="s.ok ? (dark() ? 'text-gold-300' : 'text-leaf-700') : dark() ? 'text-red-300' : 'text-red-700'">
          @if (s.ok) {
            <app-icon name="check" class="mr-1.5 inline-block h-4 w-4 align-[-3px]" />
          }
          {{ s.message }}
          @if (s.devLink) {
            <a [routerLink]="devPath(s.devLink)" [queryParams]="devQuery(s.devLink)" class="font-semibold underline">(Prototype: open the confirmation link)</a>
          }
        </p>
      }
    </div>
  `,
})
export class FormStatus {
  readonly state = input<ActionResult>(null);
  readonly dark = input(false);
  protected devPath = (l: string) => l.split('?')[0];
  protected devQuery = (l: string) => Object.fromEntries(new URLSearchParams(l.split('?')[1] ?? ''));
}

/**
 * Inline validation: a field is checked when the visitor leaves it (focusout) and re-checked as they
 * type once it has shown an error; everything is checked on submit and the first bad field is focused.
 * Bind on the <form>: (focusout)="check($event)" (input)="recheck($event)", and add `novalidate`.
 */
abstract class ValidatedForm {
  protected readonly rules: Record<string, Rule> = {};
  protected readonly errors = signal<Record<string, string | null>>({});
  protected readonly base: string = CONTACT_FIELD;

  protected err(name: string) {
    return this.errors()[name] ?? null;
  }
  protected cls(name: string) {
    return this.base + (this.err(name) ? ' !border-red-500 !ring-4 !ring-red-100' : '');
  }
  private field(e: Event) {
    const el = e.target as HTMLInputElement | HTMLTextAreaElement;
    return el?.name && el.name in this.rules ? el : null;
  }
  protected check(e: Event) {
    const el = this.field(e);
    if (el) this.errors.update((x) => ({ ...x, [el.name]: this.rules[el.name](el.value) }));
  }
  protected recheck(e: Event) {
    const el = this.field(e);
    if (el && this.err(el.name)) this.check(e);
  }
  /** (input) on a phone box: digits only, never more than 10. */
  protected fixPhone(e: Event) {
    const el = e.target as HTMLInputElement;
    const clean = cleanMobile(el.value);
    if (el.value !== clean) el.value = clean;
  }
  protected validateAll(form: HTMLFormElement): boolean {
    const next: Record<string, string | null> = {};
    let first: HTMLElement | null = null;
    for (const [name, rule] of Object.entries(this.rules)) {
      const el = form.elements.namedItem(name) as HTMLInputElement | null;
      next[name] = rule(el?.value ?? '');
      if (next[name] && !first) first = el;
    }
    this.errors.set(next);
    first?.focus();
    return !first;
  }
}

/** Shared submit flow: validate → read fields → POST → show result → reset on success. */
abstract class ActionForm extends ValidatedForm {
  protected readonly api = inject(Api);
  protected readonly pending = signal(false);
  protected readonly state = signal<ActionResult>(null);

  protected async submit(e: Event, group: 'site' | 'auth' | 'admin', action: string) {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    if (!this.validateAll(form)) {
      this.state.set({ ok: false, message: 'Please correct the highlighted fields.' });
      return;
    }
    this.pending.set(true);
    const res = await this.api.action(group, action, formFields(form));
    this.pending.set(false);
    this.state.set(res);
    if (res?.ok) {
      form.reset();
      this.errors.set({});
      this.onReset();
    }
  }
  protected onReset() {}
}

@Component({
  selector: 'app-newsletter-form',
  imports: [Honeypot, FormStatus, Icon, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block w-full max-w-md' },
  template: `
    <form (submit)="submit($event, 'site', 'subscribe')" class="relative w-full max-w-md">
      <app-honeypot />
      <label [for]="id + '-email'" [class]="'mb-2 block text-sm font-semibold ' + (dark() ? 'text-white/80' : 'text-ink/70')">{{ label() }}</label>
      <div [class]="'flex items-center gap-1 rounded-full p-1.5 ring-1 ' + (dark() ? 'bg-white/10 ring-white/15' : 'bg-white shadow-sm ring-black/10')">
        <input [id]="id + '-email'" name="email" type="email" required maxlength="254" placeholder="Your email address" autocomplete="email"
          [class]="'min-w-0 flex-1 bg-transparent px-4 py-2 text-base outline-none sm:text-[15px] ' + (dark() ? 'text-white placeholder:text-white/50' : 'placeholder:text-ink/40')" />
        <button type="submit" [disabled]="pending()"
          [class]="'inline-flex shrink-0 items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold transition disabled:opacity-60 ' + (dark() ? 'bg-gold-400 text-leaf-950 hover:bg-gold-300' : 'bg-leaf-700 text-white hover:bg-leaf-900')">
          {{ pending() ? 'Sending…' : button() }} <app-icon name="arrow" class="h-4 w-4" />
        </button>
      </div>
      <label [class]="'mt-3 flex items-start gap-2.5 text-xs leading-relaxed ' + (dark() ? 'text-white/70' : 'text-muted')">
        <input name="consent" type="checkbox" required class="mt-0.5 h-4 w-4 shrink-0 accent-leaf-600" />
        <span>I agree to receive the Nueva Asha Foundation newsletter by email. I can unsubscribe at any time. See our <a routerLink="/privacy-policy" class="underline">Privacy Policy</a>.</span>
      </label>
      <div class="mt-2"><app-form-status [state]="state()" [dark]="dark()" /></div>
    </form>
  `,
})
export class NewsletterForm extends ActionForm {
  readonly label = input('Subscribe to our newsletter');
  readonly button = input('Subscribe');
  readonly tone = input<'light' | 'dark'>('light');
  protected readonly dark = computed(() => this.tone() === 'dark');
  protected readonly id = `nl-${++uid}`;
}

const CONTACT_FIELD =
  'w-full rounded-xl border border-black/10 bg-cream px-4 py-3 text-base outline-none sm:text-[15px] transition focus:border-leaf-500 focus:bg-white focus:ring-4 focus:ring-leaf-100';

@Component({
  selector: 'app-contact-form',
  imports: [Honeypot, FormStatus, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form novalidate (submit)="submit($event, 'site', 'contact')" (focusout)="check($event)" (input)="recheck($event)" class="relative grid gap-4 sm:grid-cols-2">
      <app-honeypot />
      <div>
        <label for="c-name" class="mb-1.5 block text-sm font-semibold text-ink/80">Name<span class="text-violet-600">*</span></label>
        <input id="c-name" name="name" required maxlength="100" [class]="cls('name')" autocomplete="name" placeholder="Your full name"
          [attr.aria-invalid]="!!err('name')" [attr.aria-describedby]="err('name') ? 'c-name-err' : null" />
        @if (err('name'); as m) { <p id="c-name-err" class="mt-1.5 text-xs font-medium text-red-700">{{ m }}</p> }
      </div>
      <div>
        <label for="c-email" class="mb-1.5 block text-sm font-semibold text-ink/80">Email address<span class="text-violet-600">*</span></label>
        <input id="c-email" name="email" type="email" inputmode="email" required maxlength="254" [class]="cls('email')" autocomplete="email" placeholder="name@example.com"
          [attr.aria-invalid]="!!err('email')" [attr.aria-describedby]="err('email') ? 'c-email-err' : null" />
        @if (err('email'); as m) { <p id="c-email-err" class="mt-1.5 text-xs font-medium text-red-700">{{ m }}</p> }
      </div>
      <div>
        <label for="c-phone" class="mb-1.5 block text-sm font-semibold text-ink/80">Phone number <span class="font-normal text-muted">(optional)</span></label>
        <input id="c-phone" name="phone" type="tel" inputmode="numeric" (input)="fixPhone($event)" [class]="cls('phone')" autocomplete="tel" placeholder="10-digit mobile number"
          [attr.aria-invalid]="!!err('phone')" [attr.aria-describedby]="err('phone') ? 'c-phone-err' : null" />
        @if (err('phone'); as m) { <p id="c-phone-err" class="mt-1.5 text-xs font-medium text-red-700">{{ m }}</p> }
      </div>
      <div>
        <label for="c-subject" class="mb-1.5 block text-sm font-semibold text-ink/80">Subject<span class="text-violet-600">*</span></label>
        <input id="c-subject" name="subject" required maxlength="150" [class]="cls('subject')" placeholder="What is this about?"
          [attr.aria-invalid]="!!err('subject')" [attr.aria-describedby]="err('subject') ? 'c-subject-err' : null" />
        @if (err('subject'); as m) { <p id="c-subject-err" class="mt-1.5 text-xs font-medium text-red-700">{{ m }}</p> }
      </div>
      <div class="sm:col-span-2">
        <label for="c-msg" class="mb-1.5 block text-sm font-semibold text-ink/80">Message<span class="text-violet-600">*</span></label>
        <textarea id="c-msg" name="message" required maxlength="5000" rows="5" [class]="cls('message') + ' resize-y'" placeholder="How can we help? (at least 10 characters)"
          (input)="msgLen.set($any($event.target).value.trim().length)"
          [attr.aria-invalid]="!!err('message')" [attr.aria-describedby]="err('message') ? 'c-msg-err' : 'c-msg-count'"></textarea>
        <div class="mt-1.5 flex justify-between gap-3 text-xs">
          <span id="c-msg-err" class="font-medium text-red-700">{{ err('message') }}</span>
          <span id="c-msg-count" [class]="'shrink-0 ' + (msgLen() > 0 && msgLen() < 10 ? 'text-red-700' : 'text-muted')">{{ msgLen() }} / 5000</span>
        </div>
      </div>
      <button type="submit" [disabled]="pending()"
        class="inline-flex items-center justify-center gap-2 rounded-full bg-leaf-700 px-6 py-3.5 font-semibold text-white transition hover:bg-leaf-900 disabled:opacity-60 sm:col-span-2">
        {{ pending() ? 'Sending…' : 'Send message' }} <app-icon name="arrow" class="h-4 w-4" />
      </button>
      <div class="text-center sm:col-span-2"><app-form-status [state]="state()" /></div>
    </form>
  `,
})
export class ContactForm extends ActionForm {
  protected override readonly rules = {
    name: rules.name(),
    email: rules.email(),
    phone: rules.phone(false),
    subject: rules.text('a subject', 3, 150),
    message: rules.text('your message', 10, 5000),
  };
  protected readonly msgLen = signal(0);
  protected override onReset() {
    this.msgLen.set(0);
  }
}

/** Donor details form (unchanged from the current site; payment integration is out of scope for the prototype). */
@Component({
  selector: 'app-donor-form',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form novalidate (submit)="onSubmit($event)" (focusout)="check($event)" (input)="recheck($event)" class="grid gap-4 sm:grid-cols-2">
      <div>
        <label for="d-first" class="mb-1.5 block text-sm font-semibold text-ink/80">First Name<span class="text-violet-600">*</span></label>
        <input id="d-first" name="firstName" required maxlength="100" autocomplete="given-name" [class]="cls('firstName')"
          [attr.aria-invalid]="!!err('firstName')" [attr.aria-describedby]="err('firstName') ? 'd-first-err' : null" />
        @if (err('firstName'); as m) { <p id="d-first-err" class="mt-1.5 text-xs font-medium text-red-700">{{ m }}</p> }
      </div>
      <div>
        <label for="d-last" class="mb-1.5 block text-sm font-semibold text-ink/80">Last name<span class="text-violet-600">*</span></label>
        <input id="d-last" name="lastName" required maxlength="100" autocomplete="family-name" [class]="cls('lastName')"
          [attr.aria-invalid]="!!err('lastName')" [attr.aria-describedby]="err('lastName') ? 'd-last-err' : null" />
        @if (err('lastName'); as m) { <p id="d-last-err" class="mt-1.5 text-xs font-medium text-red-700">{{ m }}</p> }
      </div>
      <div>
        <label for="d-email" class="mb-1.5 block text-sm font-semibold text-ink/80">Your email<span class="text-violet-600">*</span></label>
        <input id="d-email" name="email" type="email" inputmode="email" required maxlength="254" autocomplete="email" placeholder="name@example.com" [class]="cls('email')"
          [attr.aria-invalid]="!!err('email')" [attr.aria-describedby]="err('email') ? 'd-email-err' : null" />
        @if (err('email'); as m) { <p id="d-email-err" class="mt-1.5 text-xs font-medium text-red-700">{{ m }}</p> }
      </div>
      <div>
        <label for="d-phone" class="mb-1.5 block text-sm font-semibold text-ink/80">Phone Number<span class="text-violet-600">*</span></label>
        <input id="d-phone" name="phone" type="tel" inputmode="numeric" required (input)="fixPhone($event)" autocomplete="tel" placeholder="10-digit mobile number" [class]="cls('phone')"
          [attr.aria-invalid]="!!err('phone')" [attr.aria-describedby]="err('phone') ? 'd-phone-err' : null" />
        @if (err('phone'); as m) { <p id="d-phone-err" class="mt-1.5 text-xs font-medium text-red-700">{{ m }}</p> }
      </div>
      <button type="submit"
        class="inline-flex items-center justify-center gap-2 rounded-full bg-violet-600 px-6 py-3.5 font-semibold text-white shadow-lg shadow-violet-600/25 transition hover:bg-violet-700 sm:col-span-2">
        Donate Now <app-icon name="arrow" class="h-4 w-4" />
      </button>
      <p role="status" aria-live="polite" [class]="'min-h-5 text-center text-sm sm:col-span-2 ' + (done() ? 'text-leaf-700' : 'text-red-700')">
        @if (done()) {
          Thank you! We'll be in touch soon.
        } @else if (invalid()) {
          Please correct the highlighted fields.
        }
      </p>
    </form>
  `,
})
export class DonorForm extends ValidatedForm {
  protected override readonly base =
    'w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-base outline-none sm:text-[15px] transition focus:border-leaf-500 focus:ring-4 focus:ring-leaf-100';
  protected override readonly rules = {
    firstName: rules.name('first name'),
    lastName: rules.name('last name'),
    email: rules.email(),
    phone: rules.phone(true),
  };
  protected readonly done = signal(false);
  protected readonly invalid = signal(false);
  protected onSubmit(e: Event) {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const ok = this.validateAll(form);
    this.invalid.set(!ok);
    this.done.set(ok);
    if (ok) {
      form.reset();
      this.errors.set({});
    }
  }
}

/** Newsletter confirm / unsubscribe button (POST only — the emailed GET link never changes anything by itself). */
@Component({
  selector: 'app-token-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (state()?.ok) {
      <p role="status" class="rounded-2xl bg-leaf-50 p-5 text-lg font-medium text-leaf-800 ring-1 ring-leaf-100">{{ state()!.message }}</p>
    } @else {
      <form (submit)="go($event)" class="space-y-4">
        <button type="submit" [disabled]="pending() || !token()"
          [class]="'inline-flex items-center rounded-full px-7 py-4 font-semibold text-white transition disabled:opacity-60 ' + (kind() === 'confirm' ? 'bg-leaf-700 hover:bg-leaf-900' : 'bg-violet-600 hover:bg-violet-700')">
          {{ pending() ? 'Please wait…' : kind() === 'confirm' ? 'Confirm my subscription' : 'Unsubscribe me' }}
        </button>
        @if (state() && !state()!.ok) {
          <p role="alert" class="text-red-700">{{ state()!.message }}</p>
        }
        @if (!token()) {
          <p class="text-red-700">This link is missing its token. Please use the link from your email.</p>
        }
      </form>
    }
  `,
})
export class TokenForm {
  private readonly api = inject(Api);
  readonly token = input('');
  readonly kind = input.required<'confirm' | 'unsubscribe'>();
  protected readonly pending = signal(false);
  protected readonly state = signal<ActionResult>(null);
  protected async go(e: Event) {
    e.preventDefault();
    this.pending.set(true);
    this.state.set(await this.api.action('site', this.kind() === 'confirm' ? 'confirm-subscription' : 'unsubscribe', { token: this.token() }));
    this.pending.set(false);
  }
}

@Component({
  selector: 'app-copy-button',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" (click)="copy()" [attr.aria-label]="'Copy ' + label()"
      [class]="'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition ' + (copied() ? 'bg-leaf-600 text-white' : 'bg-white text-leaf-900 ring-1 ring-black/10 hover:ring-leaf-500')">
      @if (copied()) {
        <app-icon name="check" class="h-3.5 w-3.5" /> Copied
      } @else {
        Copy
      }
    </button>
  `,
})
export class CopyButton {
  readonly value = input.required<string>();
  readonly label = input.required<string>();
  protected readonly copied = signal(false);
  protected async copy() {
    try {
      await navigator.clipboard.writeText(this.value());
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1600);
    } catch {
      /* clipboard unavailable — value stays selectable */
    }
  }
}
