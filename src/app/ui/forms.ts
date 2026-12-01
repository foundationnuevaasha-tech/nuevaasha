import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api, formFields, type ActionResult } from '../core/api';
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

/** Shared submit flow: read fields → POST → show result → reset on success. */
abstract class ActionForm {
  protected readonly api = inject(Api);
  protected readonly pending = signal(false);
  protected readonly state = signal<ActionResult>(null);

  protected async submit(e: Event, group: 'site' | 'auth' | 'admin', action: string) {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    this.pending.set(true);
    const res = await this.api.action(group, action, formFields(form));
    this.pending.set(false);
    this.state.set(res);
    if (res?.ok) form.reset();
  }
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
    <form (submit)="submit($event, 'site', 'contact')" class="relative grid gap-4 sm:grid-cols-2">
      <app-honeypot />
      <div>
        <label for="c-name" class="mb-1.5 block text-sm font-semibold text-ink/80">Name<span class="text-violet-600">*</span></label>
        <input id="c-name" name="name" required maxlength="100" [class]="field" autocomplete="name" />
      </div>
      <div>
        <label for="c-email" class="mb-1.5 block text-sm font-semibold text-ink/80">Email address<span class="text-violet-600">*</span></label>
        <input id="c-email" name="email" type="email" required maxlength="254" [class]="field" autocomplete="email" />
      </div>
      <div>
        <label for="c-phone" class="mb-1.5 block text-sm font-semibold text-ink/80">Phone number <span class="font-normal text-muted">(optional)</span></label>
        <input id="c-phone" name="phone" type="tel" maxlength="20" [class]="field" autocomplete="tel" />
      </div>
      <div>
        <label for="c-subject" class="mb-1.5 block text-sm font-semibold text-ink/80">Subject<span class="text-violet-600">*</span></label>
        <input id="c-subject" name="subject" required maxlength="150" [class]="field" />
      </div>
      <div class="sm:col-span-2">
        <label for="c-msg" class="mb-1.5 block text-sm font-semibold text-ink/80">Message<span class="text-violet-600">*</span></label>
        <textarea id="c-msg" name="message" required minlength="10" maxlength="5000" rows="5" [class]="field + ' resize-y'"></textarea>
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
  protected readonly field = CONTACT_FIELD;
}

/** Donor details form (unchanged from the current site; payment integration is out of scope for the prototype). */
@Component({
  selector: 'app-donor-form',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form (submit)="onSubmit($event)" class="grid gap-4 sm:grid-cols-2">
      <div>
        <label for="d-first" class="mb-1.5 block text-sm font-semibold text-ink/80">First Name<span class="text-violet-600">*</span></label>
        <input id="d-first" required autocomplete="given-name" [class]="field" />
      </div>
      <div>
        <label for="d-last" class="mb-1.5 block text-sm font-semibold text-ink/80">Last name<span class="text-violet-600">*</span></label>
        <input id="d-last" required autocomplete="family-name" [class]="field" />
      </div>
      <div>
        <label for="d-email" class="mb-1.5 block text-sm font-semibold text-ink/80">Your email<span class="text-violet-600">*</span></label>
        <input id="d-email" type="email" required autocomplete="email" [class]="field" />
      </div>
      <div>
        <label for="d-phone" class="mb-1.5 block text-sm font-semibold text-ink/80">Phone Number<span class="text-violet-600">*</span></label>
        <input id="d-phone" type="tel" required autocomplete="tel" [class]="field" />
      </div>
      <button type="submit"
        class="inline-flex items-center justify-center gap-2 rounded-full bg-violet-600 px-6 py-3.5 font-semibold text-white shadow-lg shadow-violet-600/25 transition hover:bg-violet-700 sm:col-span-2">
        Donate Now <app-icon name="arrow" class="h-4 w-4" />
      </button>
      <p role="status" class="h-5 text-center text-sm text-leaf-700 sm:col-span-2">
        @if (done()) {
          Thank you! We'll be in touch soon.
        }
      </p>
    </form>
  `,
})
export class DonorForm {
  protected readonly done = signal(false);
  protected readonly field =
    'w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-base outline-none sm:text-[15px] transition focus:border-leaf-500 focus:ring-4 focus:ring-leaf-100';
  protected onSubmit(e: Event) {
    e.preventDefault();
    this.done.set(true);
    (e.target as HTMLFormElement).reset();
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
