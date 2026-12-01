import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Api, formFields, type ActionResult } from '../../core/api';
import { AdminData } from '../admin-data';
import { btn, INPUT, LABEL } from '../ui/admin-ui';
import { Lucide } from '../ui/lucide';

/** Admin sign-in (email + password only — no MFA, by the foundation's decision). */
@Component({
  selector: 'app-admin-login',
  imports: [RouterLink, Lucide],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <div class="flex min-h-screen w-full items-center justify-center px-4 py-12">
      <div class="w-full max-w-sm">
        <div class="mb-8 flex flex-col items-center text-center">
          <img src="/images/logo.png" alt="" width="600" height="739" class="h-16 w-auto" />
          <h1 class="mt-4 font-display text-3xl text-leaf-950">Admin sign in</h1>
          <p class="mt-1 text-sm text-muted-foreground">Nueva Asha Foundation website</p>
        </div>
        <div class="rounded-2xl border bg-white p-6 shadow-sm">
          <form (submit)="submit($event)" class="space-y-4">
            <div class="space-y-1.5">
              <label for="email" [class]="label">Email address</label>
              <input id="email" name="email" type="email" autocomplete="username" required maxlength="254" autofocus [class]="input + ' h-10'" [value]="email()" />
            </div>
            <div class="space-y-1.5">
              <label for="password" [class]="label">Password</label>
              <input id="password" name="password" type="password" autocomplete="current-password" required maxlength="200" [class]="input + ' h-10'" />
            </div>
            @if (state() && !state()!.ok) {
              <p role="alert" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 ring-1 ring-red-200">{{ state()!.message }}</p>
            }
            <button type="submit" [disabled]="pending()" [class]="submitCls">{{ pending() ? 'Signing in…' : 'Sign in' }}</button>
          </form>
        </div>
        <p class="mt-4 flex items-start gap-2 text-xs text-muted-foreground">
          <app-lucide name="shield-check" class="mt-0.5 text-leaf-600" />
          Accounts lock for 15 minutes after 5 failed attempts. Sessions expire after 8 hours. Forgotten your password? Ask a Super Admin to reset your account.
        </p>
        <p class="mt-6 text-center text-sm"><a routerLink="/" class="font-semibold text-leaf-700 hover:underline">← Back to the website</a></p>
      </div>
    </div>
  `,
})
export class AdminLoginPage {
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  private readonly data = inject(AdminData);
  protected readonly label = LABEL;
  protected readonly input = INPUT;
  protected readonly submitCls = btn('default', 'default', 'h-10 w-full');
  protected readonly pending = signal(false);
  protected readonly state = signal<ActionResult>(null);
  protected readonly email = signal('');

  protected async submit(e: Event) {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    this.pending.set(true);
    const res = await this.api.action('auth', 'login', formFields(form));
    this.pending.set(false);
    this.state.set(res);
    if (res?.ok) {
      await this.data.loadSession();
      void this.router.navigateByUrl(res.redirect ?? '/admin');
    } else {
      // Keep the email after a failed attempt; always clear the password.
      this.email.set(res?.email ?? '');
      const pw = form.elements.namedItem('password') as HTMLInputElement | null;
      if (pw) pw.value = '';
    }
  }
}
