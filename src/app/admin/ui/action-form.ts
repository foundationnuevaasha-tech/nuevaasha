import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Api, formFields, type ActionResult } from '../../core/api';
import { AdminData } from '../admin-data';
import { btn, type BtnSize, type BtnVariant } from './admin-ui';

/**
 * Wraps one admin action (ported from ActionForm.tsx). Posts the form's fields (+ `hidden`) to
 * /api/{group}/{action} and shows the server's response inline — including permission refusals, so
 * reviewers can see the checks happen on the server. Successful changes refresh every admin view.
 */
@Component({
  selector: 'app-action-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <form (submit)="submit($event)" [class]="formClass()" [attr.aria-busy]="pending()">
      <ng-content />
      @if (state(); as s) {
        <p [attr.role]="s.ok ? 'status' : 'alert'"
          [class]="'mt-2 block max-w-md rounded-lg px-3 py-2 text-sm ' + (s.ok ? 'bg-leaf-50 text-leaf-800' : 'bg-red-50 text-red-800 ring-1 ring-red-200')">
          {{ s.ok ? '✓ ' : '⚠ ' }}{{ s.message }}
        </p>
      }
    </form>
  `,
})
export class ActionForm {
  /** "admin/save-post", "auth/change-password", … */
  readonly action = input.required<string>();
  readonly hidden = input<Record<string, string>>({});
  readonly confirm = input<string>();
  readonly formClass = input('');
  /** Keep typed values after success (e.g. edit forms); new-item forms reset. */
  readonly resetOnSuccess = input(false);
  readonly done = output<ActionResult>();

  private readonly api = inject(Api);
  private readonly data = inject(AdminData);
  private readonly router = inject(Router);
  readonly pending = signal(false);
  protected readonly state = signal<ActionResult>(null);

  protected async submit(e: Event) {
    e.preventDefault();
    if (this.pending()) return;
    const c = this.confirm();
    if (c && !window.confirm(c)) return;
    const form = e.target as HTMLFormElement;
    const [group, name] = this.action().split('/') as ['site' | 'auth' | 'admin', string];
    this.pending.set(true);
    const res = await this.api.action(group, name, { ...formFields(form), ...this.hidden() });
    this.pending.set(false);
    this.state.set(res);
    this.done.emit(res);
    if (res?.ok) {
      if (this.resetOnSuccess()) form.reset();
      this.data.changed();
      if (res.redirect) void this.router.navigateByUrl(res.redirect);
    }
  }
}

/** Submit button that disables itself and shows `pendingLabel` while its form is submitting. */
@Component({
  selector: 'app-submit',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <button type="submit" [disabled]="busy() || disabled()" [class]="cls()" [attr.aria-label]="ariaLabel() ?? null" [attr.aria-pressed]="pressed() ?? null">
      @if (busy() && pendingLabel()) {
        {{ pendingLabel() }}
      } @else {
        <ng-content />
      }
    </button>
  `,
})
export class SubmitButton {
  readonly variant = input<BtnVariant>('default');
  readonly size = input<BtnSize>('default');
  readonly disabled = input(false);
  readonly pendingLabel = input<string>();
  readonly ariaLabel = input<string>();
  readonly pressed = input<boolean>();
  readonly extra = input('');
  private readonly form = inject(ActionForm, { optional: true });
  protected readonly busy = computed(() => !!this.form?.pending());
  protected readonly cls = computed(() => btn(this.variant(), this.size(), this.extra()));
}
