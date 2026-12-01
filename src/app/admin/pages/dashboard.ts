import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminData } from '../admin-data';
import { fmtDate, NoAccess, PageTitle, Panel } from '../ui/admin-ui';
import { Lucide, type LucideName } from '../ui/lucide';

@Component({
  selector: 'app-admin-dashboard',
  imports: [RouterLink, Lucide, PageTitle, Panel, NoAccess],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-title heading="Dashboard" lead="An overview of the website's content and recent activity." />
    @if (view.value(); as r) {
      @if (r.ok) {
        <ul class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          @for (s of stats(); track s.label) {
            <li>
              <a [routerLink]="s.href" class="flex items-start gap-4 rounded-2xl border bg-white p-5 transition hover:border-leaf-500">
                <span class="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-leaf-50 text-leaf-700"><app-lucide [name]="s.icon" [size]="20" /></span>
                <span>
                  <span class="block text-sm text-muted-foreground">{{ s.label }}</span>
                  <span class="block font-display text-3xl font-semibold text-leaf-950">{{ s.value }}</span>
                  <span class="block text-xs text-muted-foreground">{{ s.sub }}</span>
                </span>
              </a>
            </li>
          }
        </ul>

        <div class="mt-8 grid gap-6 lg:grid-cols-2">
          @for (b of [{ title: 'Recent content activity', rows: r.data.contentActions }, { title: 'Recent administrative activity', rows: r.data.adminActions }]; track b.title) {
            <app-panel [heading]="b.title">
              <a actions routerLink="/admin/audit" class="text-sm font-semibold text-leaf-700 hover:underline">Full audit log</a>
              @if (b.rows.length === 0) {
                <p class="text-sm text-muted-foreground">No activity yet.</p>
              } @else {
                <ul class="divide-y">
                  @for (a of b.rows; track a.id) {
                    <li class="flex items-start justify-between gap-4 py-2.5 text-sm">
                      <span>
                        <span class="font-medium capitalize text-leaf-950">{{ a.action }}</span> {{ a.entity }}
                        @if (a.detail) {
                          <span class="block text-muted-foreground">{{ a.detail }}</span>
                        }
                      </span>
                      <span class="shrink-0 text-right text-xs text-muted-foreground">{{ a.actor }}<br />{{ fmtDate(a.at) }}</span>
                    </li>
                  }
                </ul>
              }
            </app-panel>
          }
        </div>

        <app-panel heading="Quick actions" extra="mt-6">
          <div class="flex flex-wrap gap-2">
            @for (q of quick; track q[0]) {
              <a [routerLink]="q[0]" class="rounded-lg border px-3 py-2 text-sm font-semibold text-leaf-800 hover:border-leaf-500 hover:bg-leaf-50">{{ q[1] }}</a>
            }
          </div>
          <p class="mt-4 flex items-center gap-2 text-xs text-muted-foreground"><app-lucide name="users" [size]="14" /> All changes are recorded in the audit log with the user who made them.</p>
        </app-panel>
      } @else {
        <app-no-access what="the dashboard" />
      }
    } @else {
      <p class="text-muted-foreground">Loading…</p>
    }
  `,
})
export class AdminDashboardPage {
  protected readonly view = inject(AdminData).view('dashboard');
  protected readonly fmtDate = fmtDate;
  protected readonly quick = [
    ['/admin/homepage/slides/new', 'Add carousel slide'],
    ['/admin/blog/new', 'Write a blog post'],
    ['/admin/projects/new', 'Add a project'],
    ['/admin/stories/new', 'Add a story'],
    ['/admin/gallery', 'Add gallery photos'],
    ['/admin/scholarships', 'Update scholarship amounts'],
  ];
  protected readonly stats = computed(() => {
    const r = this.view.value();
    if (!r?.ok) return [];
    const s = r.data.stats;
    const rows: { label: string; value: number; sub: string; href: string; icon: LucideName }[] = [
      { label: 'Published pages', value: 15, sub: 'public routes', href: '/', icon: 'book-open' },
      { label: 'Projects', value: s['projects'], sub: `${s['projectsPublished']} published`, href: '/admin/projects', icon: 'folder-kanban' },
      { label: 'Blog posts', value: s['posts'], sub: `${s['postsPublished']} published`, href: '/admin/blog', icon: 'newspaper' },
      { label: 'Stories', value: s['stories'], sub: `${s['storiesSample']} sample`, href: '/admin/stories', icon: 'book-open' },
      { label: 'Gallery images', value: s['images'], sub: `${s['albums']} albums`, href: '/admin/gallery', icon: 'image' },
      { label: 'Carousel slides', value: s['slides'], sub: `${s['slidesLive']} live`, href: '/admin/homepage', icon: 'gallery-horizontal' },
      { label: 'Subscribers', value: s['subscribers'], sub: `${s['subscribersPending']} awaiting confirmation`, href: '/admin/newsletter', icon: 'megaphone' },
      { label: 'New messages', value: s['messagesNew'], sub: `${s['messages']} total`, href: '/admin/messages', icon: 'inbox' },
    ];
    return rows;
  });
}
