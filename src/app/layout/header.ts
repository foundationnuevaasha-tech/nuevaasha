import { DOCUMENT } from '@angular/common';
import { afterNextRender, ChangeDetectionStrategy, Component, computed, effect, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map } from 'rxjs';
import { contact, links, type NavProject } from '../core/site';
import { FitImage } from '../ui/fit-image';
import { Icon } from '../ui/icon';

/* Information architecture — ordered by visitor intent:
   learn who we are → see the work → scholarships → stories & updates → talk to us. */
const NAV: { label: string; href: string; wide?: boolean; mega?: boolean }[] = [
  { label: 'Home', href: '/', wide: true },
  { label: 'About', href: '/about' },
  { label: 'Projects', href: '/projects', mega: true },
  { label: 'Scholarships', href: '/scholarships' },
  { label: 'Stories', href: '/stories', wide: true },
  { label: 'Newsletter', href: '/newsletter', wide: true },
  { label: 'Blog', href: links.blog },
  { label: 'Gallery', href: '/gallery', wide: true },
  { label: 'Contact', href: '/contact' },
];

@Component({
  selector: 'app-header',
  imports: [RouterLink, Icon, FitImage],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:scroll)': 'onScroll()',
    '(document:mousedown)': 'onDocDown($event)',
    '(document:keydown.escape)': 'onEscape()',
  },
  templateUrl: './header.html',
})
export class Header {
  readonly projects = input.required<NavProject[]>();

  private readonly router = inject(Router);
  private readonly doc = inject(DOCUMENT);
  protected readonly nav = NAV;
  protected readonly links = links;
  protected readonly contact = contact;

  protected readonly pathname = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.path()),
    ),
    { initialValue: this.path() },
  );
  protected readonly isProject = computed(() => this.pathname().startsWith('/projects'));

  protected readonly scrolled = signal(false);
  protected readonly megaOpen = signal(false);
  protected readonly drawer = signal(false);

  private readonly megaRef = viewChild<ElementRef<HTMLElement>>('mega');
  private readonly drawerRef = viewChild<ElementRef<HTMLElement>>('drawerPanel');
  private readonly burgerRef = viewChild<ElementRef<HTMLButtonElement>>('burger');
  private hoverTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    afterNextRender(() => this.onScroll());
    // Close everything on navigation.
    effect(() => {
      this.pathname();
      this.megaOpen.set(false);
      this.drawer.set(false);
    });
    // Drawer: lock page scroll and move focus into the drawer while open.
    effect((onCleanup) => {
      if (!this.drawer()) return;
      const body = this.doc.body;
      const prev = body.style.overflow;
      body.style.overflow = 'hidden';
      setTimeout(() => this.drawerRef()?.nativeElement.querySelector<HTMLElement>('a,button')?.focus());
      onCleanup(() => (body.style.overflow = prev));
    });
  }

  private path() {
    return this.router.url.split(/[?#]/)[0] || '/';
  }

  protected onScroll() {
    this.scrolled.set((this.doc.defaultView?.scrollY ?? 0) > 24);
  }
  protected onDocDown(e: MouseEvent) {
    const el = this.megaRef()?.nativeElement;
    if (this.megaOpen() && el && !el.contains(e.target as Node)) this.megaOpen.set(false);
  }
  protected onEscape() {
    if (this.megaOpen()) this.megaOpen.set(false);
    if (this.drawer()) this.closeDrawer();
  }

  protected openSoon() {
    if (this.hoverTimer) clearTimeout(this.hoverTimer);
    this.hoverTimer = setTimeout(() => this.megaOpen.set(true), 80);
  }
  protected closeSoon() {
    if (this.hoverTimer) clearTimeout(this.hoverTimer);
    this.hoverTimer = setTimeout(() => this.megaOpen.set(false), 180);
  }
  protected closeDrawer() {
    this.drawer.set(false);
    this.burgerRef()?.nativeElement.focus();
  }

  protected isOn(n: { href: string }) {
    const p = this.pathname();
    return n.href === '/' ? p === '/' : p === n.href || p.startsWith(`${n.href}/`);
  }

  /** Text links — no containers. Underline grows from the left on hover; solid when active. */
  protected item(on: boolean) {
    return `group/nav relative inline-flex items-center gap-1.5 whitespace-nowrap px-2.5 py-2 text-[15px] xl:px-3 font-medium tracking-[-0.005em] transition-colors rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-leaf-500 ${
      on ? 'text-violet-700' : 'text-violet-600/75 hover:text-violet-700'
    }`;
  }
  protected dot(on: boolean) {
    return `absolute inset-x-3 -bottom-px h-[2px] origin-left rounded-full bg-violet-600 transition-transform duration-300 ease-out ${
      on ? 'scale-x-100' : 'scale-x-0 group-hover/nav:scale-x-100 group-hover/nav:bg-leaf-900/25'
    }`;
  }
}
