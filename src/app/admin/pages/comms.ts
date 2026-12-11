import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { monthLabel } from '../../../shared/newsletter-format';
import { ISSUE_SECTIONS, type IssueItem, type IssueSection, type Media, type Story } from '../../../shared/types';
import { AdminData } from '../admin-data';
import { ActionForm, SubmitButton } from '../ui/action-form';
import { BODY_HINT, btn, Field, fmtDate, NoAccess, PageTitle, Panel, SelectField, StatusBadge, TABLE, TD, TH, TR } from '../ui/admin-ui';
import { DeleteButton, MediaPicker, PublishToggle } from '../ui/controls';
import { Lucide } from '../ui/lucide';

/** Same rule as the server (cms/queries.ts storyCleared): published + consent + author approval, or a sample. */
const storyCleared = (s: Story) => s.status === 'published' && (s.sample || (s.consentRecorded && !!s.authorApproved));

/* ════════════ Messages ════════════ */

@Component({
  selector: 'app-admin-messages',
  imports: [PageTitle, StatusBadge, ActionForm, SubmitButton, NoAccess],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (view.value(); as r) {
      @if (r.ok) {
        <app-page-title heading="Contact messages" lead="Messages sent through the website's contact form. Each one also triggers a notification email to the foundation and a confirmation to the sender." />
        @if (r.data.messages.length === 0) {
          <p class="rounded-2xl border bg-white p-6 text-muted-foreground">No messages yet. Try sending one from the website’s Contact page.</p>
        } @else {
          <ul class="space-y-4">
            @for (m of r.data.messages; track m.id) {
              <li class="rounded-2xl border bg-white p-5">
                <div class="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p class="font-semibold text-leaf-950">{{ m.subject }}</p>
                    <p class="text-sm text-muted-foreground">
                      {{ m.name }} · <a class="underline" [href]="'mailto:' + m.email">{{ m.email }}</a>{{ m.phone ? ' · ' + m.phone : '' }} · {{ fmtDate(m.createdAt) }}
                    </p>
                  </div>
                  <div class="flex items-start gap-2">
                    <app-status-badge [status]="m.status" />
                    <app-action-form action="admin/mark-message-read" [hidden]="{ id: m.id }">
                      <app-submit size="sm" variant="outline">Mark as {{ m.status === 'new' ? 'read' : 'new' }}</app-submit>
                    </app-action-form>
                  </div>
                </div>
                <p class="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{{ m.message }}</p>
              </li>
            }
          </ul>
        }
      } @else {
        <app-no-access what="contact messages" />
      }
    } @else {
      <p class="text-muted-foreground">Loading…</p>
    }
  `,
})
export class AdminMessagesPage {
  protected readonly view = inject(AdminData).view('messages');
  protected readonly fmtDate = fmtDate;
}

/* ════════════ Outbox ════════════ */

@Component({
  selector: 'app-admin-outbox',
  imports: [PageTitle, NoAccess],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (view.value(); as r) {
      @if (r.ok) {
        <app-page-title heading="Email outbox"
          [lead]="r.data.live ? 'Resend is configured: these emails were also delivered through Resend.' : 'Prototype: Resend isn\\'t configured, so emails are recorded here instead of being sent. This shows exactly what visitors and staff would receive.'" />
        @if (r.data.outbox.length === 0) {
          <p class="rounded-2xl border bg-white p-6 text-muted-foreground">No emails yet. Subscribe to the newsletter or send a contact message on the website.</p>
        } @else {
          <ul class="space-y-4">
            @for (e of r.data.outbox; track e.id) {
              <li class="rounded-2xl border bg-white p-5">
                <div class="flex flex-wrap justify-between gap-2 text-sm">
                  <p><span class="text-muted-foreground">To:</span> <span class="font-medium">{{ e.to }}</span></p>
                  <p class="text-muted-foreground"><span class="rounded-full bg-sand px-2 py-0.5 text-xs font-semibold text-ink/70">{{ e.kind }}</span> · {{ fmtDate(e.createdAt) }}</p>
                </div>
                @if (e.status) {
                  <p [class]="'mt-2 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ' + (e.status.startsWith('Sent') ? 'bg-leaf-100 text-leaf-800' : 'bg-red-100 text-red-800')">{{ e.status }}</p>
                }
                <p class="mt-2 font-semibold text-leaf-950">{{ e.subject }}</p>
                <pre class="mt-2 whitespace-pre-wrap rounded-lg bg-sand/50 p-3 font-sans text-sm leading-relaxed">{{ e.text }}</pre>
              </li>
            }
          </ul>
        }
      } @else {
        <app-no-access what="the email outbox" />
      }
    } @else {
      <p class="text-muted-foreground">Loading…</p>
    }
  `,
})
export class AdminOutboxPage {
  protected readonly view = inject(AdminData).view('outbox');
  protected readonly fmtDate = fmtDate;
}

/* ════════════ Audit log ════════════ */

@Component({
  selector: 'app-admin-audit',
  imports: [PageTitle, NoAccess],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (view.value(); as r) {
      @if (r.ok) {
        <app-page-title heading="Audit log" lead="Every sign-in, change, publication and deletion, with who did it and when. Passwords and secrets are never logged." />
        <div class="overflow-x-auto rounded-2xl border bg-white">
          <table [class]="t.table">
            <thead><tr [class]="t.tr"><th [class]="t.th">When</th><th [class]="t.th">Who</th><th [class]="t.th">Action</th><th [class]="t.th">What</th><th [class]="t.th">Details</th></tr></thead>
            <tbody>
              @for (a of r.data.audit; track a.id) {
                <tr [class]="t.tr">
                  <td [class]="t.td + ' text-muted-foreground'">{{ fmtDate(a.at) }}</td>
                  <td [class]="t.td">{{ a.actor }}</td>
                  <td [class]="t.td + ' font-medium capitalize'">{{ a.action }}</td>
                  <td [class]="t.td">{{ a.entity }}</td>
                  <td [class]="t.td + ' max-w-md whitespace-normal text-muted-foreground'">{{ a.detail }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      } @else {
        <app-no-access what="the audit log" />
      }
    } @else {
      <p class="text-muted-foreground">Loading…</p>
    }
  `,
})
export class AdminAuditPage {
  protected readonly view = inject(AdminData).view('audit');
  protected readonly fmtDate = fmtDate;
  protected readonly t = { table: TABLE, th: TH, td: TD, tr: TR };
}

/* ════════════ Subscribers & campaigns ════════════ */

@Component({
  selector: 'app-admin-newsletter',
  imports: [PageTitle, Panel, Field, StatusBadge, ActionForm, SubmitButton, NoAccess],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (view.value(); as r) {
      @if (r.ok) {
        <app-page-title heading="Newsletter"
          [lead]="r.data.verified + ' verified subscriber(s). Campaigns are only ever sent to subscribers who confirmed their email address, and every email has an unsubscribe link.'" />

        <app-panel heading="Subscribers">
          <form class="mb-4 flex flex-wrap items-end gap-3" role="search" (submit)="filter($event)">
            <label class="text-sm"><span class="mb-1 block font-medium">Search email</span><input name="q" [value]="q() ?? ''" class="h-9 rounded-lg border px-2.5" /></label>
            <label class="text-sm">
              <span class="mb-1 block font-medium">Status</span>
              <select name="status" class="h-9 rounded-lg border bg-white px-2.5">
                @for (s of ['all', 'subscribed', 'pending', 'unsubscribed']; track s) {
                  <option [value]="s" [selected]="s === statusFilter()">{{ s }}</option>
                }
              </select>
            </label>
            <button class="h-9 rounded-lg bg-leaf-700 px-4 text-sm font-semibold text-white">Filter</button>
          </form>
          <div class="overflow-x-auto">
            <table [class]="t.table">
              <thead>
                <tr [class]="t.tr">
                  <th [class]="t.th">Email</th><th [class]="t.th">Status</th><th [class]="t.th">Consent given</th><th [class]="t.th">Verified</th>
                  <th [class]="t.th">Source</th><th [class]="t.th">History</th><th [class]="t.th"></th>
                </tr>
              </thead>
              <tbody>
                @for (s of shown(); track s.id) {
                  <tr [class]="t.tr">
                    <td [class]="t.td + ' font-medium'">{{ s.email }} @if (s.sample) {<span class="text-xs text-muted-foreground">(sample)</span>}</td>
                    <td [class]="t.td"><app-status-badge [status]="s.status" /></td>
                    <td [class]="t.td" [title]="s.consentText">{{ fmtDate(s.consentAt) }}</td>
                    <td [class]="t.td">{{ fmtDate(s.verifiedAt) }}</td>
                    <td [class]="t.td">{{ s.source }}</td>
                    <td [class]="t.td + ' text-xs text-muted-foreground'">{{ history(s.id) }}</td>
                    <td [class]="t.td">
                      @if (s.status !== 'unsubscribed') {
                        <app-action-form action="admin/set-subscriber-status" [hidden]="{ id: s.id }" [confirm]="'Unsubscribe ' + s.email + '?'">
                          <app-submit size="sm" variant="outline">Unsubscribe</app-submit>
                        </app-action-form>
                      }
                    </td>
                  </tr>
                } @empty {
                  <tr [class]="t.tr"><td colspan="7" [class]="t.td + ' text-muted-foreground'">No subscribers match.</td></tr>
                }
              </tbody>
            </table>
          </div>
        </app-panel>

        <div class="mt-6 grid gap-6 xl:grid-cols-2">
          <app-panel heading="Campaigns">
            <ul class="divide-y">
              @for (c of r.data.campaigns; track c.id) {
                <li class="py-3">
                  <div class="flex items-start justify-between gap-3">
                    <div>
                      <p class="font-semibold text-leaf-950">{{ c.subject }}</p>
                      <p class="text-xs text-muted-foreground">Created {{ fmtDate(c.createdAt) }}{{ c.sentAt ? ' · sent ' + fmtDate(c.sentAt) + ' to ' + c.recipients : '' }}</p>
                    </div>
                    <app-status-badge [status]="c.status" />
                  </div>
                  <p class="mt-2 line-clamp-2 text-sm text-muted-foreground">{{ c.body }}</p>
                  @if (c.status === 'draft') {
                    <app-action-form action="admin/send-campaign" [hidden]="{ id: c.id }" [confirm]="'Send “' + c.subject + '” to ' + r.data.verified + ' verified subscriber(s)?'" formClass="mt-2">
                      <app-submit size="sm" pendingLabel="Sending…">Send to {{ r.data.verified }} subscriber(s)</app-submit>
                    </app-action-form>
                  }
                </li>
              }
            </ul>
          </app-panel>
          <app-panel heading="New campaign">
            <app-action-form action="admin/save-campaign" [resetOnSuccess]="true" formClass="block space-y-4">
              <app-field name="subject" label="Subject" [required]="true" [maxLength]="150" />
              <app-field name="body" label="Message" [required]="true" [textarea]="true" [rows]="8" hint="An unsubscribe link and the foundation's address are added automatically." />
              <app-submit pendingLabel="Saving…">Save draft</app-submit>
            </app-action-form>
            <p class="mt-3 text-xs text-muted-foreground">Prototype: “sent” emails appear in the Email outbox instead of being delivered. With a Resend API key they are delivered through Resend.</p>
          </app-panel>
        </div>
      } @else {
        <app-no-access what="newsletter subscribers" />
      }
    } @else {
      <p class="text-muted-foreground">Loading…</p>
    }
  `,
})
export class AdminNewsletterPage {
  /** ?q= and ?status= query params. */
  readonly q = input<string>();
  readonly status = input<string>();
  private readonly router = inject(Router);
  protected readonly view = inject(AdminData).view('newsletter');
  protected readonly fmtDate = fmtDate;
  protected readonly t = { table: TABLE, th: TH, td: TD, tr: TR };
  protected readonly statusFilter = computed(() => this.status() ?? 'all');
  protected readonly shown = computed(() => {
    const r = this.view.value();
    if (!r?.ok) return [];
    const q = (this.q() ?? '').trim().toLowerCase();
    const st = this.statusFilter();
    return r.data.subscribers.filter((s) => (st === 'all' || s.status === st) && (!q || s.email.includes(q)));
  });
  protected history(id: string) {
    const r = this.view.value();
    if (!r?.ok) return '';
    return r.data.consentEvents
      .filter((e) => e.subscriberId === id)
      .map((e) => e.type.replace('_', ' '))
      .reverse()
      .join(' → ');
  }
  protected filter(e: Event) {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    const q = String(fd.get('q') ?? '').trim();
    const status = String(fd.get('status') ?? 'all');
    void this.router.navigate([], { queryParams: { q: q || null, status: status === 'all' ? null : status } });
  }
}

/* ════════════ Newsletter editions ════════════ */

@Component({
  selector: 'app-admin-issues',
  imports: [RouterLink, Lucide, PageTitle, StatusBadge, PublishToggle, DeleteButton, NoAccess],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (view.value(); as r) {
      @if (r.ok) {
        <app-page-title heading="Newsletter editions"
          lead="Monthly editions combining beneficiary stories, project activities, scholarship updates, achievements and photo stories. Each edition is emailed to verified subscribers and archived on the website.">
          <a actions routerLink="/admin/newsletter/issues/new" [class]="btnPrimary"><app-lucide name="plus" /> New edition</a>
        </app-page-title>
        @if (issues().length === 0) {
          <p class="rounded-2xl border bg-white p-6 text-muted-foreground">No editions yet. Create the first one with “New edition”.</p>
        } @else {
          <ul class="divide-y rounded-2xl border bg-white">
            @for (i of issues(); track i.id) {
              <li class="flex flex-col gap-4 p-4 md:flex-row md:items-center">
                <div class="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-sand">
                  @if (i.cover) {
                    <img [src]="i.cover" alt="" class="absolute inset-0 h-full w-full object-cover" />
                  }
                </div>
                <div class="min-w-0 flex-1">
                  <p class="font-semibold text-leaf-950">{{ i.title }}</p>
                  <p class="text-sm text-muted-foreground">{{ monthLabel(i.month) }} · {{ i.storyIds.length }} stor{{ i.storyIds.length === 1 ? 'y' : 'ies' }} · {{ i.items.length }} other item(s)</p>
                  <div class="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <app-status-badge [status]="i.status" />
                    @if (i.sentAt) {
                      <app-status-badge status="sent" /> <span>{{ fmtDate(i.sentAt) }} to {{ i.recipients }} subscriber(s)</span>
                    } @else {
                      <span>Not emailed yet</span>
                    }
                  </div>
                </div>
                <div class="flex flex-wrap items-start gap-2">
                  <app-publish-toggle list="issues" [id]="i.id" [published]="i.status === 'published'" />
                  <a [routerLink]="['/admin/newsletter/issues', i.id]" [class]="btnOutline"><app-lucide name="pencil" [size]="14" /> Edit</a>
                  @if (i.status === 'published') {
                    <a [href]="'/newsletter/issues/' + i.slug" target="_blank" [class]="btnGhost" [attr.aria-label]="'View ' + i.title + ' on the website'"><app-lucide name="external-link" [size]="14" /></a>
                  }
                  <app-delete-button list="issues" [id]="i.id" [name]="i.title" />
                </div>
              </li>
            }
          </ul>
        }
      } @else {
        <app-no-access what="newsletter editions" />
      }
    } @else {
      <p class="text-muted-foreground">Loading…</p>
    }
  `,
})
export class AdminIssuesPage {
  protected readonly view = inject(AdminData).view('newsletter');
  protected readonly monthLabel = monthLabel;
  protected readonly fmtDate = fmtDate;
  protected readonly btnPrimary = btn();
  protected readonly btnOutline = btn('outline', 'sm');
  protected readonly btnGhost = btn('ghost', 'sm');
  protected readonly issues = computed(() => {
    const r = this.view.value();
    return r?.ok ? [...r.data.issues].sort((a, b) => b.month.localeCompare(a.month)) : [];
  });
}

/** Add or edit one item (project activity, scholarship update, achievement or photo story) in an edition. */
@Component({
  selector: 'app-issue-item-form',
  imports: [ActionForm, SubmitButton, Field, SelectField, MediaPicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-action-form action="admin/save-issue-item" [hidden]="hidden()" [resetOnSuccess]="!item()" formClass="block space-y-4">
      <div class="grid gap-4 md:grid-cols-2">
        <app-select-field [idPrefix]="key() + '-'" name="section" label="Section" [value]="item()?.section ?? section()" [options]="sections" />
        <app-field [idPrefix]="key() + '-'" name="title" label="Heading" [required]="true" [maxLength]="150" [value]="item()?.title" />
        <app-field [idPrefix]="key() + '-'" name="body" label="Text" [required]="true" [textarea]="true" [rows]="5" [value]="item()?.body" [hint]="bodyHint" extra="md:col-span-2" />
        <app-field [idPrefix]="key() + '-'" name="caption" label="Photo caption" [maxLength]="200" [value]="item()?.caption" hint="Describe what the photo shows. Required for photo stories." />
        <app-field [idPrefix]="key() + '-'" name="link" label="“Learn more” link (optional)" [maxLength]="300" [value]="item()?.link" hint="A page on this site such as /projects/sneha, or an https:// address." />
      </div>
      <div>
        <p class="mb-2 text-sm font-medium">Photograph (optional, except for photo stories)</p>
        <app-media-picker [media]="media()" [value]="item()?.image ?? ''" [allowNone]="true" />
      </div>
      <app-submit pendingLabel="Saving…" size="sm">{{ item() ? 'Save item' : 'Add item' }}</app-submit>
    </app-action-form>
  `,
})
export class IssueItemForm {
  readonly issueId = input.required<string>();
  readonly item = input<IssueItem>();
  readonly media = input.required<Media[]>();
  readonly section = input<IssueSection>('project');
  protected readonly bodyHint = BODY_HINT;
  protected readonly sections = Object.entries(ISSUE_SECTIONS).map(([value, label]) => ({ value, label }));
  protected readonly key = computed(() => this.item()?.id ?? `new-${this.section()}`);
  protected readonly hidden = computed((): Record<string, string> => ({ issueId: this.issueId(), ...(this.item() ? { itemId: this.item()!.id } : {}) }));
}

@Component({
  selector: 'app-admin-issue',
  imports: [RouterLink, Lucide, PageTitle, Panel, Field, ActionForm, SubmitButton, MediaPicker, PublishToggle, StatusBadge, IssueItemForm, NoAccess],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './issue-edit.html',
})
export class AdminIssuePage {
  readonly id = input.required<string>();
  private readonly data = inject(AdminData);
  protected readonly view = this.data.view('newsletter');
  protected readonly content = this.data.view('content');
  protected readonly bodyHint = BODY_HINT;
  protected readonly fmtDate = fmtDate;
  protected readonly monthLabel = monthLabel;
  protected readonly storyCleared = storyCleared;
  protected readonly sectionKeys = Object.keys(ISSUE_SECTIONS) as IssueSection[];
  protected readonly sectionLabels = ISSUE_SECTIONS;
  protected readonly thisMonth = new Date().toISOString().slice(0, 7);

  protected readonly issue = computed(() => {
    const r = this.view.value();
    return r?.ok ? (r.data.issues.find((x) => x.id === this.id()) ?? null) : null;
  });
  protected readonly media = computed(() => {
    const c = this.content.value();
    return c?.ok ? c.data.media : [];
  });
  protected readonly stories = computed(() => {
    const c = this.content.value();
    return c?.ok ? [...c.data.stories].sort((a, b) => Number(!!b.publishedAt) - Number(!!a.publishedAt)) : [];
  });
  protected readonly blocked = computed(() => {
    const i = this.issue();
    if (!i) return [];
    return i.storyIds.map((sid) => this.stories().find((s) => s.id === sid)).filter((s): s is Story => !!s && !storyCleared(s));
  });
  protected readonly blockedTitles = computed(() => this.blocked().map((s) => s.title).join(', '));
  protected itemsIn(sec: IssueSection) {
    return (this.issue()?.items ?? []).filter((i) => i.section === sec).sort((a, b) => a.order - b.order);
  }
  protected storyProblems(s: Story) {
    return [s.status !== 'published' && 'not published', !s.consentRecorded && 'consent missing', !s.authorApproved && 'author approval pending'].filter(Boolean).join(' · ');
  }
}
