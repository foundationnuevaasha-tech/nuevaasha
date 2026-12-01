import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { ROLES } from '../../shared/rbac';
import { AdminData } from './admin-data';
import { ActionForm } from './ui/action-form';
import { Lucide, type LucideName } from './ui/lucide';

const GROUPS: { label: string; items: { href: string; label: string; icon: LucideName }[] }[] = [
  { label: 'Overview', items: [{ href: '/admin', label: 'Dashboard', icon: 'layout-dashboard' }] },
  {
    label: 'Website content',
    items: [
      { href: '/admin/homepage', label: 'Homepage & carousel', icon: 'gallery-horizontal' },
      { href: '/admin/projects', label: 'Projects', icon: 'folder-kanban' },
      { href: '/admin/blog', label: 'Blog & updates', icon: 'newspaper' },
      { href: '/admin/stories', label: 'Stories', icon: 'book-open' },
      { href: '/admin/scholarships', label: 'Scholarships', icon: 'graduation-cap' },
      { href: '/admin/partners', label: 'Partners', icon: 'handshake' },
    ],
  },
  {
    label: 'Media',
    items: [
      { href: '/admin/gallery', label: 'Gallery', icon: 'image' },
      { href: '/admin/media', label: 'Media library', icon: 'image' },
    ],
  },
  {
    label: 'Communication',
    items: [
      { href: '/admin/newsletter/issues', label: 'Newsletter editions', icon: 'newspaper' },
      { href: '/admin/newsletter', label: 'Subscribers & campaigns', icon: 'megaphone' },
      { href: '/admin/messages', label: 'Contact messages', icon: 'inbox' },
      { href: '/admin/outbox', label: 'Email outbox', icon: 'mail' },
    ],
  },
  {
    label: 'Administration',
    items: [
      { href: '/admin/users', label: 'Users & roles', icon: 'shield' },
      { href: '/admin/account', label: 'My account', icon: 'key-round' },
      { href: '/admin/audit', label: 'Audit log', icon: 'history' },
    ],
  },
];

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, Lucide, ActionForm, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <div class="min-h-screen w-full lg:grid lg:grid-cols-[16rem_1fr]">
      <aside class="bg-leaf-950 text-white lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto">
        <div class="flex items-center gap-3 border-b border-white/10 px-5 py-4">
          <span class="inline-flex rounded-lg bg-white p-1"><img src="/images/logo.png" alt="" width="600" height="739" class="h-8 w-auto" /></span>
          <span class="leading-tight">
            <span class="block font-display text-lg">Nueva Asha</span>
            <span class="block text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-300">Admin dashboard</span>
          </span>
        </div>
        <details class="group lg:hidden">
          <summary class="cursor-pointer list-none px-5 py-3 text-sm font-semibold text-white/80">Menu ▾</summary>
          <div class="px-2 pb-4"><ng-container *ngTemplateOutlet="nav" /></div>
        </details>
        <div class="hidden px-2 py-5 lg:block"><ng-container *ngTemplateOutlet="nav" /></div>
      </aside>

      <div class="min-w-0">
        <div class="bg-gold-300 px-4 py-1.5 text-center text-xs font-semibold text-leaf-950">
          PROTOTYPE for foundation review · content is saved to a local file · emails go to the outbox until Resend is configured
        </div>
        <header class="sticky top-0 z-30 flex items-center justify-between gap-4 border-b bg-white/90 px-4 py-3 backdrop-blur sm:px-8">
          <a href="/" target="_blank" class="inline-flex items-center gap-1.5 text-sm font-semibold text-leaf-700 hover:underline">View website <app-lucide name="external-link" [size]="14" /></a>
          @if (data.session(); as s) {
            <div class="flex items-center gap-2 sm:gap-3">
              <span class="hidden text-right text-sm leading-tight sm:block">
                <span class="block font-semibold text-leaf-950">{{ s.name }}</span>
                <span class="block text-xs text-muted-foreground">{{ s.email }} · {{ roleLabel(s.role) }}</span>
              </span>
              <a routerLink="/admin/account" class="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold hover:bg-sand">
                <app-lucide name="key-round" [size]="14" /> <span class="hidden sm:inline">Change password</span>
              </a>
              <app-action-form action="auth/logout" (done)="data.session.set(null)">
                <button type="submit" class="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold hover:bg-sand">
                  <app-lucide name="log-out" [size]="14" /> Sign out
                </button>
              </app-action-form>
            </div>
          }
        </header>
        <main class="px-4 py-8 sm:px-8"><router-outlet /></main>
      </div>
    </div>

    <ng-template #nav>
      <nav aria-label="Admin" class="space-y-6">
        @for (g of groups; track g.label) {
          <div>
            <p class="px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-white/40">{{ g.label }}</p>
            <ul class="mt-2 space-y-0.5">
              @for (i of g.items; track i.href) {
                <li>
                  <a [routerLink]="i.href" [attr.aria-current]="i.href === active() ? 'page' : null"
                    [class]="'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ' + (i.href === active() ? 'bg-white text-leaf-950' : 'text-white/75 hover:bg-white/10 hover:text-white')">
                    <app-lucide [name]="i.icon" /> {{ i.label }}
                  </a>
                </li>
              }
            </ul>
          </div>
        }
      </nav>
    </ng-template>
  `,
})
export class AdminLayout {
  protected readonly data = inject(AdminData);
  private readonly router = inject(Router);
  protected readonly groups = GROUPS;
  private readonly path = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.router.url.split(/[?#]/)[0]),
    ),
    { initialValue: this.router.url.split(/[?#]/)[0] },
  );
  /** The most specific matching link is the active one (e.g. /admin/newsletter/issues over /admin/newsletter). */
  protected readonly active = computed(() => {
    const p = this.path();
    return GROUPS.flatMap((g) => g.items)
      .filter((i) => (i.href === '/admin' ? p === '/admin' : p === i.href || p.startsWith(`${i.href}/`)))
      .sort((a, b) => b.href.length - a.href.length)[0]?.href;
  });
  protected roleLabel = (r: keyof typeof ROLES) => ROLES[r].label;
}
