'use client';
import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import * as maplibregl from 'maplibre-gl';
import type { StyleSpecification } from 'maplibre-gl';

export type MapPoint = {
  id: string; lng: number; lat: number;
  ariaLabel: string;
  number?: number;            // numbered route stop
  color?: string;             // dot colour
  size?: number;              // dot diameter in px
  pulse?: boolean;            // pulsing halo (fresh upload)
  twinkle?: boolean;          // dot gently blinks (home ink map)
  delay?: number;             // animation offset in seconds, so dots don't blink in step
  period?: number;            // seconds per blink/ripple cycle
  label?: string;             // text shown under the dot
  tag?: string;               // dark tag shown above the dot when active
  active?: boolean;
  href?: string;
};
export type MapLine = { id: string; coords: [number, number][]; color: string; width?: number; dashed?: boolean; opacity?: number };

// Raster tiles under our own layers. OSM's public tiles are fine for local
// development only; set NEXT_PUBLIC_TILE_URL to a provider (MapTiler, Stadia,
// self-hosted Protomaps) before launch. Set it to "none" to show only the land outline.
const TILE_URL = process.env.NEXT_PUBLIC_TILE_URL ?? 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

function baseStyle(): StyleSpecification {
  const style: StyleSpecification = {
    version: 8,
    sources: {
      land: { type: 'geojson', data: '/geo/land-110m.json' },
    },
    layers: [
      { id: 'sea', type: 'background', paint: { 'background-color': '#DCE7F5' } },
      { id: 'land', type: 'fill', source: 'land', paint: { 'fill-color': '#F7FAFE' } },
      { id: 'coast', type: 'line', source: 'land', paint: { 'line-color': '#A9C1E3', 'line-width': 1 } },
    ],
  };
  if (TILE_URL !== 'none') {
    style.sources.tiles = { type: 'raster', tiles: [TILE_URL], tileSize: 256, maxzoom: 19, attribution: '© OpenStreetMap contributors' };
    // Desaturate and lift the tiles so they read as porcelain blue over the pale ground.
    style.layers.push({ id: 'tiles', type: 'raster', source: 'tiles', paint: {
      'raster-saturation': -0.75, 'raster-contrast': -0.15, 'raster-brightness-min': 0.12, 'raster-opacity': 0.82, 'raster-hue-rotate': 200,
    } });
  }
  return style;
}

function lineFeatures(lines: MapLine[]) {
  return {
    type: 'FeatureCollection' as const,
    features: lines.map((l) => ({
      type: 'Feature' as const,
      properties: { id: l.id, color: l.color, width: l.width ?? 4, opacity: l.opacity ?? 1, dashed: !!l.dashed },
      geometry: { type: 'LineString' as const, coordinates: l.coords },
    })),
  };
}

export function MapView({
  points, lines = [], center, zoom, fitKey, onPointClick, className = 'h-[420px]', label, maxFitZoom = 13,
}: {
  points: MapPoint[]; lines?: MapLine[]; center?: [number, number]; zoom?: number;
  fitKey?: string; onPointClick?: (id: string) => void; className?: string; label: string; maxFitZoom?: number;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const markers = useRef<maplibregl.Marker[]>([]);
  const ready = useRef(false);
  const router = useRouter();
  const clickRef = useRef(onPointClick);
  const latest = useRef({ points, lines });
  // Keep the newest props for map callbacks (runs before the effects below).
  useEffect(() => { clickRef.current = onPointClick; latest.current = { points, lines }; });

  // Create the map once.
  useEffect(() => {
    if (!el.current) return;
    const m = new maplibregl.Map({
      container: el.current, style: baseStyle(), center: center ?? [104.5, 34], zoom: zoom ?? 3.2,
      attributionControl: { compact: true }, cooperativeGestures: true, dragRotate: false, pitchWithRotate: false,
    });
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    m.on('load', () => {
      m.addSource('routes', { type: 'geojson', data: lineFeatures(latest.current.lines) });
      const common = { 'line-color': ['get', 'color'], 'line-width': ['get', 'width'], 'line-opacity': ['get', 'opacity'] } as const;
      m.addLayer({ id: 'routes-solid', type: 'line', source: 'routes', filter: ['==', ['get', 'dashed'], false],
        layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { ...common } as never });
      m.addLayer({ id: 'routes-dashed', type: 'line', source: 'routes', filter: ['==', ['get', 'dashed'], true],
        layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { ...common, 'line-dasharray': [0.6, 2.2] } as never });
      ready.current = true;
      m.resize();
    });
    map.current = m;
    return () => { ready.current = false; markers.current.forEach((mk) => mk.remove()); m.remove(); map.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Lines.
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const apply = () => (m.getSource('routes') as maplibregl.GeoJSONSource | undefined)?.setData(lineFeatures(lines));
    if (ready.current) apply(); else m.once('load', apply);
  }, [lines]);

  // Markers (HTML, so no glyph server is needed).
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    markers.current.forEach((mk) => mk.remove());
    markers.current = points.map((p) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'lx-marker';
      b.setAttribute('aria-label', p.ariaLabel);
      if (p.active) b.setAttribute('aria-current', 'true');
      const size = p.size ?? (p.number != null ? (p.active ? 34 : 28) : 16);
      if (p.pulse) {
        const h = document.createElement('span');
        h.className = 'lx-pulse';
        h.style.cssText = 'position:absolute;width:30px;height:30px;border-radius:50%;background:rgba(31,79,168,.25)';
        b.appendChild(h);
      }
      const dot = document.createElement('span');
      dot.className = 'dot';
      dot.style.cssText = `position:relative;width:${size}px;height:${size}px;background:${p.color ?? '#1F4FA8'};` +
        (p.active ? 'box-shadow:0 0 0 6px rgba(31,79,168,.22);' : '') + (p.number != null && p.active ? 'font-size:14px;' : '');
      if (p.number != null) dot.textContent = String(p.number);
      b.appendChild(dot);
      if (p.label) { const s = document.createElement('span'); s.className = 'label'; s.textContent = p.label; b.appendChild(s); }
      if (p.tag && p.active) { const s = document.createElement('span'); s.className = 'tag'; s.textContent = p.tag; b.appendChild(s); }
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        if (clickRef.current) clickRef.current(p.id);
        else if (p.href) router.push(p.href);
      });
      const mk = new maplibregl.Marker({ element: b }).setLngLat([p.lng, p.lat]).addTo(m);
      if (p.active) b.style.zIndex = '2';
      return mk;
    });
  }, [points, router]);

  // Fit to content when fitKey changes.
  useEffect(() => {
    const m = map.current;
    if (!m || !fitKey) return;
    const coords: [number, number][] = [
      ...latest.current.points.map((p) => [p.lng, p.lat] as [number, number]),
      ...latest.current.lines.flatMap((l) => l.coords),
    ];
    if (!coords.length) return;
    const b = coords.reduce((acc, c) => acc.extend(c), new maplibregl.LngLatBounds(coords[0], coords[0]));
    const run = () => m.fitBounds(b, { padding: 56, maxZoom: maxFitZoom, duration: 0 });
    if (ready.current) run(); else m.once('load', run);
  }, [fitKey, maxFitZoom]);

  return <div ref={el} role="region" aria-label={label} className={`w-full rounded-[18px] overflow-hidden bg-[#DCE7F5] ${className}`} />;
}
