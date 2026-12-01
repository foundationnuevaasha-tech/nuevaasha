import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { can, PERMISSIONS, ROLES, type Permission, type Role } from '../../../shared/rbac';
import { AdminData } from '../admin-data';
import { ActionForm, SubmitButton } from '../ui/action-form';
import { Field, fmtDate, PageTitle, Panel, SelectField, StatusBadge, TABLE, TD, TH, TR } from '../ui/admin-ui';
import { Lucide } from '../ui/lucide';

/* ════════════ My account ════════════ */

@Component({
  selector: 'app-admin-account',
  imports: [PageTitle, Panel, Field, ActionForm, SubmitButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (data.session(); as s) {
      <app-page-title heading="My account" [lead]="s.name + ' · ' + s.email + ' · ' + roleLabel(s.role)" />
      <app-panel heading="Change password" extra="max-w-xl">
        <app-action-form action="auth/change-password" [resetOnSuccess]="true" formClass="block space-y-4">
          <app-field name="current" label="Current password" type="password" [required]="true" [maxLength]="200" />
          <app-field name="next" label="New password" type="password" [required]="true" [maxLength]="200" hint="At least 12 characters. A short sentence is easy to remember and hard to guess." />
          <app-field name="confirm" label="Repeat new password" type="password" [required]="true" [maxLength]="200" />
          <app-submit pendingLabel="Saving…">Change password</app-submit>
        </app-action-form>
      </app-panel>
    }
  `,
})
export class AdminAccountPage {
  protected readonly data = inject(AdminData);
  protected roleLabel = (r: Role) => ROLES[r].label;
}

/* ════════════ Users & roles ════════════ */

const ROLE_KEYS = Object.keys(ROLES) as Role[];

@Component({
  selector: 'app-admin-users',
  imports: [PageTitle, Panel, Field, SelectField, StatusBadge, ActionForm, SubmitButton, Lucide],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-title heading="Users & roles" lead="Who can sign in and what each role may do. Permissions are checked on the server for every page and every change." />

    @if (data.can('users.manage')) {
      @if (view.value(); as r) {
        @if (r.ok) {
          <app-panel [heading]="'Accounts (' + r.data.users.length + ')'">
            <ul class="divide-y">
              @for (u of r.data.users; track u.id) {
                <li class="flex flex-col gap-3 py-4 xl:flex-row xl:items-start xl:justify-between">
                  <div>
                    <p class="font-semibold text-leaf-950">
                      {{ u.name }}
                      @if (u.id === data.session()?.userId) {
                        <span class="text-xs font-normal text-muted-foreground">(you)</span>
                      }
                    </p>
                    <p class="text-sm text-muted-foreground">{{ u.email }}</p>
                    <p class="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <app-status-badge [status]="u.disabled ? 'disabled' : 'active'" />
                      @if (u.locked) {
                        <app-status-badge status="locked" />
                      }
                      <span>{{ roleLabel(u.role) }}</span>
                      <span>· Last sign-in: {{ fmtDate(u.lastLoginAt) }}</span>
                    </p>
                  </div>
                  @if (u.id !== data.session()?.userId) {
                    <div class="flex flex-wrap items-start gap-2">
                      <app-action-form action="auth/update-user" [hidden]="{ id: u.id, op: 'role' }" formClass="flex items-end gap-2">
                        <app-select-field [idPrefix]="u.id + '-'" name="role" label="Role" [value]="u.role" [options]="roleOptions" />
                        <app-submit size="sm" variant="outline">Save role</app-submit>
                      </app-action-form>
                      <app-action-form action="auth/update-user" [hidden]="{ id: u.id, op: 'reset' }" [resetOnSuccess]="true" formClass="flex items-end gap-2">
                        <app-field [idPrefix]="u.id + '-'" name="password" label="New temporary password" type="password" [maxLength]="200" />
                        <app-submit size="sm" variant="outline">Reset</app-submit>
                      </app-action-form>
                      @if (u.locked) {
                        <app-action-form action="auth/update-user" [hidden]="{ id: u.id, op: 'unlock' }">
                          <app-submit size="sm" variant="outline">Unlock</app-submit>
                        </app-action-form>
                      }
                      <app-action-form action="auth/update-user" [hidden]="{ id: u.id, op: 'toggle' }" [confirm]="u.disabled ? undefined : 'Disable ' + u.email + '? They will be signed out immediately.'">
                        <app-submit size="sm" [variant]="u.disabled ? 'default' : 'destructive'">{{ u.disabled ? 'Enable' : 'Disable' }}</app-submit>
                      </app-action-form>
                    </div>
                  }
                </li>
              }
            </ul>
          </app-panel>

          <app-panel heading="Create an account" extra="mt-6">
            <app-action-form action="auth/create-user" [resetOnSuccess]="true" formClass="grid gap-4 md:grid-cols-2">
              <app-field idPrefix="new-" name="name" label="Full name" [required]="true" [maxLength]="120" />
              <app-field idPrefix="new-" name="email" label="Email address" type="email" [required]="true" [maxLength]="254" />
              <app-select-field idPrefix="new-" name="role" label="Role" value="editor" [options]="roleOptions" />
              <app-field idPrefix="new-" name="password" label="Temporary password" type="password" [required]="true" [maxLength]="200"
                hint="At least 12 characters. Share it securely; they can change it under “Change password”." />
              <div><app-submit pendingLabel="Creating…">Create account</app-submit></div>
            </app-action-form>
          </app-panel>
        } @else {
          <p class="rounded-2xl border bg-white p-5 text-sm text-muted-foreground">{{ r.message }}</p>
        }
      } @else {
        <p class="text-muted-foreground">Loading…</p>
      }
    } @else {
      <p class="rounded-2xl border bg-white p-5 text-sm text-muted-foreground">Only Super Admins can manage accounts. Your own password can be changed under “Change password”.</p>
    }

    <app-panel heading="Permission matrix" extra="mt-6">
      <div class="overflow-x-auto">
        <table [class]="t.table">
          <thead>
            <tr [class]="t.tr">
              <th [class]="t.th">Permission</th>
              @for (role of roles; track role) {
                <th [class]="t.th + ' text-center'">{{ roleLabel(role) }}</th>
              }
            </tr>
          </thead>
          <tbody>
            @for (p of perms; track p) {
              <tr [class]="t.tr">
                <td [class]="t.td"><span class="font-medium">{{ permLabel(p) }}</span><span class="block font-mono text-xs text-muted-foreground">{{ p }}</span></td>
                @for (role of roles; track role) {
                  <td [class]="t.td + ' text-center'">
                    @if (allowed(role, p)) {
                      <span class="inline-flex text-leaf-600" role="img" aria-label="Allowed"><app-lucide name="check" /></span>
                    } @else {
                      <span class="inline-flex text-muted-foreground/50" role="img" aria-label="Not allowed"><app-lucide name="minus" /></span>
                    }
                  </td>
                }
              </tr>
            }
          </tbody>
        </table>
      </div>
    </app-panel>
  `,
})
export class AdminUsersPage {
  protected readonly data = inject(AdminData);
  /** Only requested for Super Admins; the server refuses everyone else anyway. */
  protected readonly view = this.data.view('users');
  protected readonly fmtDate = fmtDate;
  protected readonly t = { table: TABLE, th: TH, td: TD, tr: TR };
  protected readonly roles = ROLE_KEYS;
  protected readonly roleOptions = ROLE_KEYS.map((r) => ({ value: r, label: ROLES[r].label }));
  protected readonly perms = Object.keys(PERMISSIONS) as Permission[];
  protected roleLabel = (r: Role) => ROLES[r].label;
  protected permLabel = (p: Permission) => PERMISSIONS[p];
  protected allowed = (r: Role, p: Permission) => can(r, p);
}
