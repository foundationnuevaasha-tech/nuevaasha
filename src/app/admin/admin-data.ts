import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { catchError, firstValueFrom, map, of } from 'rxjs';
import type { Permission, Role } from '../../shared/rbac';
import type {
  Album, AuditEntry, Campaign, ConsentEvent, ContactMessage, GalleryImage, HomeSection, ImpactStat, Issue, Media, OutboxEmail, Partner, Post, Project, Scholarship,
  ScholarshipPage, Slide, Story, Subscriber,
} from '../../shared/types';

export type AdminSession = { userId: string; name: string; email: string; role: Role; permissions: Permission[] };

export type ContentView = {
  slides: Slide[];
  homeSections: HomeSection[];
  impactStats: ImpactStat[];
  projects: Project[];
  posts: Post[];
  stories: Story[];
  scholarships: Scholarship[];
  scholarshipPage: ScholarshipPage;
  partners: Partner[];
  albums: Album[];
  images: GalleryImage[];
  media: Media[];
  cloudinaryConfigured: boolean;
};
export type DashboardView = {
  stats: Record<string, number>;
  contentActions: AuditEntry[];
  adminActions: AuditEntry[];
};
export type NewsletterView = {
  subscribers: Omit<Subscriber, 'token'>[];
  consentEvents: ConsentEvent[];
  campaigns: Campaign[];
  issues: Issue[];
  verified: number;
};
export type UsersView = { users: { id: string; name: string; email: string; role: Role; disabled: boolean; locked: boolean; lastLoginAt: string | null }[] };
type Views = {
  dashboard: DashboardView;
  content: ContentView;
  messages: { messages: ContactMessage[] };
  outbox: { outbox: OutboxEmail[]; live: boolean };
  audit: { audit: AuditEntry[] };
  newsletter: NewsletterView;
  users: UsersView;
};

/** Result of a view load: data, or a server refusal shown as <app-no-access>. */
export type Loaded<T> = { ok: true; data: T } | { ok: false; status: number; message: string };

/**
 * Admin data access. `version` bumps after every successful change, and every view resource
 * depends on it, so all admin pages refetch from the server after a save (the Next.js admin
 * re-rendered server components the same way).
 */
@Injectable({ providedIn: 'root' })
export class AdminData {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  readonly version = signal(0);
  readonly session = signal<AdminSession | null>(null);

  async loadSession() {
    const s = await firstValueFrom(this.http.get<AdminSession | null>('/api/session').pipe(catchError(() => of(null))));
    this.session.set(s);
    return s;
  }

  can(p: Permission) {
    return !!this.session()?.permissions.includes(p);
  }

  changed() {
    this.version.update((v) => v + 1);
  }

  /** Reactive view loader; refetches whenever `version` changes. 401 → back to sign-in. */
  view<K extends keyof Views>(name: K) {
    return rxResource({
      params: () => this.version(),
      stream: () =>
        this.http.get<Views[K]>(`/api/admin/data/${name}`).pipe(
          map((data): Loaded<Views[K]> => ({ ok: true, data })),
          catchError((e: HttpErrorResponse) => {
            if (e.status === 401) {
              this.session.set(null);
              void this.router.navigate(['/admin/login']);
            }
            return of<Loaded<Views[K]>>({ ok: false, status: e.status, message: e.error?.message ?? 'Could not load this page.' });
          }),
        ),
    });
  }
}
