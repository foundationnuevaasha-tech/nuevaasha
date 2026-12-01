import { ChangeDetectionStrategy, Component, effect, ElementRef, inject, input } from '@angular/core';
import {
  ArrowDown, ArrowUp, BookOpen, Check, ExternalLink, Eye, EyeOff, FolderKanban, GalleryHorizontal, GraduationCap, Handshake, History, Image, Inbox, KeyRound,
  LayoutDashboard, LogOut, Mail, Megaphone, Minus, Newspaper, Pencil, Plus, Power, Shield, ShieldCheck, Trash2, Users, type IconNode,
} from 'lucide';

const ICONS = {
  'arrow-down': ArrowDown, 'arrow-up': ArrowUp, 'book-open': BookOpen, check: Check, 'external-link': ExternalLink, eye: Eye, 'eye-off': EyeOff,
  'folder-kanban': FolderKanban, 'gallery-horizontal': GalleryHorizontal, 'graduation-cap': GraduationCap, handshake: Handshake, history: History, image: Image,
  inbox: Inbox, 'key-round': KeyRound, 'layout-dashboard': LayoutDashboard, 'log-out': LogOut, mail: Mail, megaphone: Megaphone, minus: Minus, newspaper: Newspaper,
  pencil: Pencil, plus: Plus, power: Power, shield: Shield, 'shield-check': ShieldCheck, trash: Trash2, users: Users,
} satisfies Record<string, IconNode>;
export type LucideName = keyof typeof ICONS;

const SVG = 'http://www.w3.org/2000/svg';

/** Lucide icon (same icon set as the Next.js admin). Built with DOM APIs from static icon data — no innerHTML. */
@Component({
  selector: 'app-lucide',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex shrink-0', 'aria-hidden': 'true' },
  template: '',
})
export class Lucide {
  readonly name = input.required<LucideName>();
  readonly size = input(16);
  private readonly el = inject(ElementRef<HTMLElement>);

  constructor() {
    effect(() => {
      const host = this.el.nativeElement;
      const svg = document.createElementNS(SVG, 'svg');
      const s = String(this.size());
      for (const [k, v] of Object.entries({ width: s, height: s, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }))
        svg.setAttribute(k, v);
      for (const [tag, attrs] of ICONS[this.name()]) {
        const child = document.createElementNS(SVG, tag);
        for (const [k, v] of Object.entries(attrs)) child.setAttribute(k, String(v));
        svg.appendChild(child);
      }
      host.replaceChildren(svg);
    });
  }
}
