'use client';
import { useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import * as maplibregl from 'maplibre-gl';
import type { LayerSpecification, StyleSpecification } from 'maplibre-gl';
import { LOCALES, type Locale } from '@/lib/types';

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

// Base map. By default we draw OpenFreeMap's free vector tiles (OpenStreetMap data, no key,
// commercial use allowed) with our own porcelain-blue style, so place and road names can be
// shown in the site's language. Set NEXT_PUBLIC_TILE_URL to a raster tile URL to use that
// instead (its labels are whatever the provider draws), or to "none" for the land outline only.
const TILE_URL = process.env.NEXT_PUBLIC_TILE_URL ?? '';
const VECTOR_URL = 'https://tiles.openfreemap.org/planet';
const GLYPHS_URL = 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf';

/** Name in the site's language, then English, then a Latin spelling, then the local name. */
function nameExpr(lang: Locale) {
  const keys = lang === 'en' ? ['name:en', 'name_en'] : [`name:${lang}`, 'name:en', 'name_en'];
  return ['coalesce', ...keys.map((k) => ['get', k]), ['get', 'name:latin'], ['get', 'name']];
}

// Symbol layers whose text follows the site's language.
const LABEL_LAYERS = ['water-name', 'road-name', 'place-minor', 'place-town', 'place-city', 'place-state', 'place-country'];

const INK = '#33476B', HALO = 'rgba(247,250,254,0.92)';
const textPaint = (color = INK) => ({ 'text-color': color, 'text-halo-color': HALO, 'text-halo-width': 1.4 });

function vectorLayers(lang: Locale): LayerSpecification[] {
  const name = nameExpr(lang) as never;
  const s = 'omt';
  const road = (classes: string[]) => ['match', ['get', 'class'], classes, true, false] as never;
  return [
    { id: 'landuse-res', type: 'fill', source: s, 'source-layer': 'landuse', filter: ['==', ['get', 'class'], 'residential'] as never,
      paint: { 'fill-color': '#EEF3FA', 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 9, 0, 12, 1] as never } },
    { id: 'park', type: 'fill', source: s, 'source-layer': 'park', paint: { 'fill-color': '#E4EFEC', 'fill-opacity': 0.8 } },
    { id: 'wood', type: 'fill', source: s, 'source-layer': 'landcover', filter: ['match', ['get', 'class'], ['wood', 'grass'], true, false] as never,
      paint: { 'fill-color': '#E8F1EE', 'fill-opacity': 0.6 } },
    { id: 'water', type: 'fill', source: s, 'source-layer': 'water', filter: ['!=', ['get', 'brunnel'], 'tunnel'] as never,
      paint: { 'fill-color': '#D3E2F5' } },
    { id: 'waterway', type: 'line', source: s, 'source-layer': 'waterway', filter: ['!=', ['get', 'brunnel'], 'tunnel'] as never,
      paint: { 'line-color': '#C3D6F0', 'line-width': ['interpolate', ['linear'], ['zoom'], 8, 0.5, 14, 2.5] as never } },
    { id: 'building', type: 'fill', source: s, 'source-layer': 'building', minzoom: 14,
      paint: { 'fill-color': '#E6EDF7', 'fill-outline-color': '#D6E0EE' } },
    { id: 'road-minor', type: 'line', source: s, 'source-layer': 'transportation', minzoom: 12,
      filter: road(['minor', 'service', 'track']), layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#FFFFFF', 'line-width': ['interpolate', ['exponential', 1.5], ['zoom'], 12, 0.5, 18, 10] as never } },
    { id: 'road-major-casing', type: 'line', source: s, 'source-layer': 'transportation', minzoom: 7,
      filter: road(['motorway', 'trunk', 'primary', 'secondary', 'tertiary']), layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#D2DEEE', 'line-width': ['interpolate', ['exponential', 1.5], ['zoom'], 7, 1, 18, 22] as never } },
    { id: 'road-major', type: 'line', source: s, 'source-layer': 'transportation', minzoom: 7,
      filter: road(['motorway', 'trunk', 'primary', 'secondary', 'tertiary']), layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': ['match', ['get', 'class'], ['motorway', 'trunk'], '#C9DAF2', '#FFFFFF'] as never,
        'line-width': ['interpolate', ['exponential', 1.5], ['zoom'], 7, 0.6, 18, 18] as never } },
    { id: 'rail', type: 'line', source: s, 'source-layer': 'transportation', minzoom: 10, filter: road(['rail', 'transit']),
      paint: { 'line-color': '#BCCBE0', 'line-width': 1, 'line-dasharray': [3, 2] } },
    { id: 'boundary-province', type: 'line', source: s, 'source-layer': 'boundary', minzoom: 4,
      filter: ['all', ['==', ['get', 'admin_level'], 4], ['!=', ['get', 'maritime'], 1]] as never,
      paint: { 'line-color': '#B9CBE6', 'line-width': 0.8, 'line-dasharray': [3, 2] } },
    { id: 'boundary-country', type: 'line', source: s, 'source-layer': 'boundary',
      filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1], ['!=', ['get', 'disputed'], 1]] as never,
      paint: { 'line-color': '#9FB8DE', 'line-width': ['interpolate', ['linear'], ['zoom'], 3, 0.8, 10, 1.6] as never } },
    { id: 'boundary-disputed', type: 'line', source: s, 'source-layer': 'boundary',
      filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1], ['==', ['get', 'disputed'], 1]] as never,
      paint: { 'line-color': '#9FB8DE', 'line-width': ['interpolate', ['linear'], ['zoom'], 3, 0.8, 10, 1.6] as never, 'line-dasharray': [2, 2] } },
    { id: 'water-name', type: 'symbol', source: s, 'source-layer': 'water_name',
      layout: { 'text-field': name, 'text-font': ['Noto Sans Italic'], 'text-size': 12, 'text-max-width': 6 },
      paint: textPaint('#5C7DB0') },
    { id: 'road-name', type: 'symbol', source: s, 'source-layer': 'transportation_name', minzoom: 13,
      layout: { 'text-field': name, 'text-font': ['Noto Sans Regular'], 'symbol-placement': 'line', 'text-size': 11, 'text-rotation-alignment': 'map' },
      paint: textPaint('#5A6B88') },
    { id: 'place-minor', type: 'symbol', source: s, 'source-layer': 'place', minzoom: 11,
      filter: ['match', ['get', 'class'], ['village', 'suburb', 'quarter', 'neighbourhood', 'hamlet'], true, false] as never,
      layout: { 'text-field': name, 'text-font': ['Noto Sans Regular'], 'text-size': 11, 'text-max-width': 8 }, paint: textPaint('#4C5F80') },
    { id: 'place-town', type: 'symbol', source: s, 'source-layer': 'place', minzoom: 8, filter: ['==', ['get', 'class'], 'town'] as never,
      layout: { 'text-field': name, 'text-font': ['Noto Sans Regular'], 'text-size': 12, 'text-max-width': 8 }, paint: textPaint() },
    { id: 'place-city', type: 'symbol', source: s, 'source-layer': 'place', filter: ['==', ['get', 'class'], 'city'] as never,
      layout: { 'text-field': name, 'text-font': ['Noto Sans Bold'], 'text-max-width': 8,
        'text-size': ['interpolate', ['linear'], ['zoom'], 4, 11, 12, 16] as never, 'symbol-sort-key': ['get', 'rank'] as never },
      paint: textPaint() },
    { id: 'place-state', type: 'symbol', source: s, 'source-layer': 'place', minzoom: 4, maxzoom: 8, filter: ['==', ['get', 'class'], 'state'] as never,
      layout: { 'text-field': name, 'text-font': ['Noto Sans Italic'], 'text-size': 12, 'text-transform': 'uppercase', 'text-letter-spacing': 0.08, 'text-max-width': 8 },
      paint: textPaint('#6E86AD') },
    { id: 'place-country', type: 'symbol', source: s, 'source-layer': 'place', maxzoom: 6, filter: ['==', ['get', 'class'], 'country'] as never,
      layout: { 'text-field': name, 'text-font': ['Noto Sans Bold'], 'text-size': 13, 'text-max-width': 8 }, paint: textPaint('#3E5A8C') },
  ];
}

function baseStyle(lang: Locale): StyleSpecification {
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
  if (TILE_URL === 'none') return style;
  if (TILE_URL) {
    style.sources.tiles = { type: 'raster', tiles: [TILE_URL], tileSize: 256, maxzoom: 19, attribution: '© OpenStreetMap contributors' };
    // Desaturate and lift the tiles so they read as porcelain blue over the pale ground.
    style.layers.push({ id: 'tiles', type: 'raster', source: 'tiles', paint: {
      'raster-saturation': -0.75, 'raster-contrast': -0.15, 'raster-brightness-min': 0.12, 'raster-opacity': 0.82, 'raster-hue-rotate': 200,
    } });
    return style;
  }
  style.glyphs = GLYPHS_URL;
  style.sources.omt = { type: 'vector', url: VECTOR_URL };
  style.layers.push(...vectorLayers(lang));
  return style;
}

// MapLibre's tile worker is copied into public/ at build time (scripts/copy-maplibre-worker.mjs);
// without this, vector tiles and GeoJSON layers (land, routes) never draw.
if (typeof window !== 'undefined') maplibregl.setWorkerUrl(`/maplibre-gl-worker.js?v=${maplibregl.getVersion()}`);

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

/**
 * Hide the names that would overlap another pin or a name already shown, so crowded pins stay readable. Points come
 * first in the order given (active ones before the rest); zooming in, hovering or focusing a pin
 * shows its name.
 */
function declutter(markers: maplibregl.Marker[]) {
  const pins = markers.map((mk) => {
    const el = mk.getElement();
    const name = el.querySelector<HTMLElement>('.label');
    return { name, box: name?.getBoundingClientRect(), dot: el.querySelector('.dot')!.getBoundingClientRect(), active: el.hasAttribute('aria-current') };
  });
  const shown: DOMRect[] = [];
  const overlap = (a: DOMRect, b: DOMRect, gap: number) => a.left < b.right + gap && b.left < a.right + gap && a.top < b.bottom && b.top < a.bottom;
  for (const { name, box, dot, active } of pins.sort((a, b) => Number(b.active) - Number(a.active))) {
    if (!name || !box) continue;
    const clash = shown.some((o) => overlap(box, o, 4)) || (!active && pins.some((p) => p.dot !== dot && overlap(box, p.dot, 0)));
    name.classList.toggle('crowded', clash);
    if (!clash) shown.push(box);
  }
}

export function MapView({
  points, lines = [], center, zoom, fitKey, fitTo, onPointClick, className = 'h-[420px]', label, maxFitZoom = 13,
}: {
  points: MapPoint[]; lines?: MapLine[]; center?: [number, number]; zoom?: number;
  /** Refit the map when this changes: to `fitTo` if given, else to all its points and lines. */
  fitKey?: string; fitTo?: [number, number][]; onPointClick?: (id: string) => void; className?: string; label: string; maxFitZoom?: number;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const markers = useRef<maplibregl.Marker[]>([]);
  const ready = useRef(false);
  const router = useRouter();
  const params = useParams<{ lang?: string }>();
  const lang: Locale = (LOCALES as readonly string[]).includes(params?.lang ?? '') ? (params!.lang as Locale) : 'en';
  const clickRef = useRef(onPointClick);
  const latest = useRef({ points, lines, fitTo });
  // Keep the newest props for map callbacks (runs before the effects below).
  useEffect(() => { clickRef.current = onPointClick; latest.current = { points, lines, fitTo }; });

  // Create the map once.
  useEffect(() => {
    if (!el.current) return;
    const m = new maplibregl.Map({
      container: el.current, style: baseStyle(lang), center: center ?? [104.5, 34], zoom: zoom ?? 3.2,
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
    m.on('zoomend', () => declutter(markers.current));
    m.on('resize', () => declutter(markers.current));
    map.current = m;
    // Follow the box's size, e.g. when a hidden tab with the map is shown again.
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => m.resize()) : null;
    ro?.observe(el.current);
    return () => { ro?.disconnect(); ready.current = false; markers.current.forEach((mk) => mk.remove()); m.remove(); map.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Labels follow the site's language when it changes.
  useEffect(() => {
    const m = map.current;
    if (!m || TILE_URL) return;
    const apply = () => LABEL_LAYERS.forEach((id) => { if (m.getLayer(id)) m.setLayoutProperty(id, 'text-field', nameExpr(lang) as never); });
    if (ready.current) apply(); else m.once('load', apply);
  }, [lang]);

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
    declutter(markers.current);
  }, [points, router]);

  // Fit to content when fitKey changes.
  useEffect(() => {
    const m = map.current;
    if (!m || !fitKey) return;
    const coords: [number, number][] = latest.current.fitTo ?? [
      ...latest.current.points.map((p) => [p.lng, p.lat] as [number, number]),
      ...latest.current.lines.flatMap((l) => l.coords),
    ];
    if (!coords.length) return;
    const b = coords.reduce((acc, c) => acc.extend(c), new maplibregl.LngLatBounds());
    const run = () => m.fitBounds(b, { padding: 56, maxZoom: maxFitZoom, duration: 0 });
    if (ready.current) run(); else m.once('load', run);
  }, [fitKey, maxFitZoom]);

  return <div ref={el} role="region" aria-label={label} className={`w-full rounded-[18px] overflow-hidden bg-[#DCE7F5] ${className}`} />;
}
