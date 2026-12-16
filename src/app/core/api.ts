import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, firstValueFrom, map, of, type Observable } from 'rxjs';
import type { Album, GalleryImage, HomeSection, ImpactStat, Issue, Partner, Post, Project, Scholarship, ScholarshipPage, Slide, Story } from '../../shared/types';

/** Result of a form action (contact, newsletter, admin saves). Mirrors the server's AdminState/FormState. */
export type ActionResult = { ok: boolean; message: string; at?: number; redirect?: string; devLink?: string; email?: string } | null;
export type Fields = Record<string, string | string[] | boolean | number | null | undefined>;

/** Typed client for /api (see src/server/api.ts). Missing items resolve to null instead of throwing. */
@Injectable({ providedIn: 'root' })
export class Api {
  private readonly http = inject(HttpClient);

  private get<T>(path: string): Observable<T> {
    return this.http.get<T>(`/api/public/${path}`);
  }
  private maybe<T>(path: string): Observable<T | null> {
    return this.get<T>(path).pipe(catchError(() => of(null)));
  }

  projects = () => this.get<Project[]>('projects');
  project = (slug: string) => this.maybe<Project>(`projects/${encodeURIComponent(slug)}`);
  posts = () => this.get<Post[]>('posts');
  post = (slug: string) => this.maybe<Post>(`posts/${encodeURIComponent(slug)}`);
  stories = () => this.get<Story[]>('stories');
  story = (slug: string) => this.maybe<Story>(`stories/${encodeURIComponent(slug)}`);
  issues = () => this.get<Issue[]>('issues');
  issue = (slug: string) => this.maybe<{ issue: Issue; stories: Story[] }>(`issues/${encodeURIComponent(slug)}`);
  slides = () => this.get<Slide[]>('slides');
  gallery = () => this.get<(Album & { images: GalleryImage[] })[]>('gallery');
  partners = () => this.get<Partner[]>('partners');
  scholarships = () => this.get<{ programmes: Scholarship[]; page: ScholarshipPage }>('scholarships');
  homeSections = () => this.get<HomeSection[]>('home-sections');
  impactStats = () => this.get<ImpactStat[]>('impact-stats');

  /** POST /api/:group/:action. Booleans become "on" (checkbox semantics the server actions expect). */
  action(group: 'site' | 'auth' | 'admin', name: string, fields: Fields = {}): Promise<ActionResult> {
    const body: Record<string, string | string[]> = {};
    for (const [k, v] of Object.entries(fields)) {
      if (v === true) body[k] = 'on';
      else if (v === false || v == null) continue;
      else body[k] = Array.isArray(v) ? v : String(v);
    }
    return firstValueFrom(
      this.http.post<ActionResult>(`/api/${group}/${name}`, { fields: body }).pipe(
        map((r) => r ?? null),
        catchError((e) => of<ActionResult>({ ok: false, message: e?.error?.message ?? 'Something went wrong. Please try again.' })),
      ),
    );
  }
}

/** Reads a <form>'s fields into a plain object (repeated names → arrays, unchecked boxes omitted). */
export function formFields(form: HTMLFormElement): Fields {
  const out: Record<string, string | string[]> = {};
  new FormData(form).forEach((v, k) => {
    if (typeof v !== 'string') return;
    const prev = out[k];
    out[k] = prev === undefined ? v : Array.isArray(prev) ? [...prev, v] : [prev, v];
  });
  return out;
}
