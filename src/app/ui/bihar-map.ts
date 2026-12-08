import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import type { FeatureCollection, Geometry } from 'geojson';

type Props = { name: string; code: string; label: [number, number] };
type Districts = FeatureCollection<Geometry, Props>;

// Logo palette: purple land on a soft purple sea, gold star-coloured pins (see styles.css @theme).
const COLORS = { water: '#a99bd3', land: '#6450a0', landHover: '#7462b0', border: '#ffffff', pin: '#ffc850', pinDark: '#e8ab2e' };

/**
 * Interactive map of Bihar's 38 districts (Census 2011 boundaries, DataMeet, MIT licence), ported from BiharMap.
 * Drawn purely from /data/bihar-districts.geojson — no third-party map tiles are loaded.
 * Leaflet needs `window`, so it is imported only in the browser after first render.
 */
@Component({
  selector: 'app-bihar-map',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div [class]="'relative isolate overflow-hidden rounded-[1.75rem] ring-1 ring-black/5 ' + mapClass()">
      <div #el class="bihar-map h-full w-full" [style.background]="water"></div>
      @if (status() !== 'ready') {
        <div class="absolute inset-0 flex items-center justify-center bg-[#a99bd3] text-sm font-medium text-white">
          {{ status() === 'failed' ? "The map couldn't be loaded." : 'Loading map of Bihar…' }}
        </div>
      }
      <p class="pointer-events-none absolute bottom-2 right-3 z-[500] text-[10px] text-white/80">District boundaries: Census 2011 · DataMeet</p>
    </div>
  `,
})
export class BiharMap {
  readonly mapClass = input('');
  protected readonly water = COLORS.water;
  protected readonly status = signal<'loading' | 'ready' | 'failed'>('loading');
  private readonly el = viewChild.required<ElementRef<HTMLDivElement>>('el');

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(async () => {
      try {
        const [L, data] = await Promise.all([
          import('leaflet').then((m) => m.default ?? m),
          fetch('/data/bihar-districts.geojson').then((r) => (r.ok ? (r.json() as Promise<Districts>) : Promise.reject(r.status))),
        ]);
        const container = this.el().nativeElement;
        const bounds = L.geoJSON(data).getBounds();
        const map = L.map(container, {
          maxBounds: bounds.pad(0.35),
          maxBoundsViscosity: 0.9,
          minZoom: 6,
          maxZoom: 11,
          zoomSnap: 0.25,
          scrollWheelZoom: false,
          attributionControl: false,
        });
        const base = { color: COLORS.border, weight: 1, opacity: 0.55, fillColor: COLORS.land, fillOpacity: 1 };
        L.geoJSON(data, {
          style: () => base,
          onEachFeature: (feature, layer) => {
            const path = layer as import('leaflet').Path;
            path.on({ mouseover: () => path.setStyle({ fillColor: COLORS.landHover }), mouseout: () => path.setStyle({ fillColor: COLORS.land }) });
            layer.bindTooltip(feature.properties.name, { sticky: true, className: 'bihar-tip', direction: 'top' });
          },
        }).addTo(map);

        // Gold map pin (SVG) — no external marker images.
        const pin = L.divIcon({
          className: '',
          html: `<svg width="26" height="36" viewBox="0 0 26 36" aria-hidden="true" style="filter:drop-shadow(0 2px 2px rgb(0 0 0 / .25))">
            <path d="M13 0C5.8 0 0 5.6 0 12.6 0 22 13 36 13 36s13-14 13-23.4C26 5.6 20.2 0 13 0z" fill="${COLORS.pin}"/>
            <path d="M13 0v36s13-14 13-23.4C26 5.6 20.2 0 13 0z" fill="${COLORS.pinDark}"/>
            <circle cx="13" cy="12.5" r="4.6" fill="#fff"/></svg>`,
          iconSize: [26, 36],
          iconAnchor: [13, 36],
          tooltipAnchor: [0, 2],
        });
        for (const f of data.features) {
          L.marker(f.properties.label, { icon: pin, title: f.properties.name, alt: f.properties.name, keyboard: true })
            .bindTooltip(f.properties.name, { permanent: true, direction: 'bottom', className: 'bihar-label', offset: [0, 4] })
            .addTo(map);
        }

        // Fit Bihar into view now and whenever the container is resized.
        let frame = 0;
        const fit = () => {
          cancelAnimationFrame(frame);
          frame = requestAnimationFrame(() => {
            map.invalidateSize();
            map.fitBounds(bounds, { padding: [16, 16] });
          });
        };
        map.fitBounds(bounds, { padding: [16, 16] });
        const ro = new ResizeObserver(fit);
        ro.observe(container);
        this.status.set('ready');
        destroyRef.onDestroy(() => {
          ro.disconnect();
          cancelAnimationFrame(frame);
          map.remove();
        });
      } catch {
        this.status.set('failed');
      }
    });
  }
}
