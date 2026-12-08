import { ChangeDetectionStrategy, Component, computed, ElementRef, input, signal, viewChild } from '@angular/core';
import { FitImage, isGraphic, PHOTO_FILTER } from './fit-image';
import { Icon } from './icon';
import { cdn } from '../../shared/cdn';

export type GalleryItem = { id: string; src: string; alt: string; caption: string; album?: string };

/** Responsive grid + accessible lightbox (native <dialog>: focus trap, Esc to close, arrow keys to browse). Ported from GalleryGrid.tsx. */
@Component({
  selector: 'app-gallery-grid',
  imports: [FitImage, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul class="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
      @for (it of visible(); track it.id; let i = $index) {
        <li>
          <button type="button" (click)="show(i)"
            class="group relative block aspect-[4/3] w-full overflow-hidden rounded-2xl bg-leaf-100 ring-1 ring-black/5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-leaf-500">
            <app-fit-image [src]="it.src" [alt]="it.alt" sizes="(min-width:768px) 33vw, 50vw" imgClass="transition duration-700 group-hover:scale-105" />
            <span class="absolute inset-x-0 bottom-0 bg-gradient-to-t from-leaf-950/85 to-transparent p-3 pt-10 text-left text-sm font-medium text-white opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-visible:opacity-100">{{ it.caption }}</span>
            <span class="sr-only">Open larger image</span>
          </button>
        </li>
      }
    </ul>

    @if (shown() < items().length) {
      <div class="mt-10 text-center">
        <button type="button" (click)="shown.set(shown() + pageSize())"
          class="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 font-semibold text-leaf-900 ring-1 ring-black/10 transition hover:ring-leaf-600">
          Load more photos ({{ items().length - shown() }} more)
        </button>
      </div>
    }

    <dialog #dlg [attr.aria-label]="item() ? item()!.caption || item()!.alt : 'Image preview'" (click)="onBackdrop($event)" (close)="open.set(null)"
      (keydown.arrowright)="step(1)" (keydown.arrowleft)="step(-1)"
      class="m-auto max-h-none max-w-none bg-transparent p-0 backdrop:bg-leaf-950/90 backdrop:backdrop-blur-sm">
      @if (item(); as it) {
        <figure class="relative flex w-[min(92vw,72rem)] flex-col items-center">
          <div class="relative h-[min(75vh,48rem)] w-full">
            <img [src]="cdn(it.src, 2000)" [alt]="it.alt" [class]="'absolute inset-0 h-full w-full object-contain ' + (isGraphic(it.src) ? '' : filter)" />
          </div>
          <figcaption class="mt-4 max-w-2xl px-4 text-center text-white">
            <span class="font-medium">{{ it.caption }}</span>
            @if (it.album) {
              <span class="block text-sm text-white/60">{{ it.album }}</span>
            }
            <span class="mt-1 block text-xs text-white/50">{{ open()! + 1 }} / {{ items().length }}</span>
          </figcaption>
          <button type="button" (click)="close()" aria-label="Close"
            class="absolute -top-2 right-0 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-2xl text-white hover:bg-white/25 sm:-right-2">×</button>
          @if (items().length > 1) {
            <button type="button" (click)="step(-1)" aria-label="Previous image" class="absolute left-2 top-[40%] inline-flex h-12 w-12 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25">
              <app-icon name="chevron" class="h-6 w-6 rotate-90" />
            </button>
            <button type="button" (click)="step(1)" aria-label="Next image" class="absolute right-2 top-[40%] inline-flex h-12 w-12 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25">
              <app-icon name="chevron" class="h-6 w-6 -rotate-90" />
            </button>
          }
        </figure>
      }
    </dialog>
  `,
})
export class GalleryGrid {
  protected readonly isGraphic = isGraphic;
  protected readonly cdn = cdn;
  protected readonly filter = PHOTO_FILTER;
  readonly items = input.required<GalleryItem[]>();
  readonly pageSize = input(9);

  protected readonly shown = signal(9);
  protected readonly open = signal<number | null>(null);
  private readonly dlg = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');

  protected readonly visible = computed(() => this.items().slice(0, this.shown()));
  protected readonly item = computed(() => (this.open() === null ? null : this.items()[this.open()!]));

  ngOnInit() {
    this.shown.set(this.pageSize());
  }

  protected show(i: number) {
    this.open.set(i);
    this.dlg().nativeElement.showModal();
  }
  protected close() {
    this.dlg().nativeElement.close();
  }
  protected step(d: number) {
    const n = this.items().length;
    this.open.update((i) => (i === null ? i : (i + d + n) % n));
  }
  protected onBackdrop(e: MouseEvent) {
    if (e.target === this.dlg().nativeElement) this.close();
  }
}
