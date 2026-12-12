'use client';
import { useMemo, useState } from 'react';
import { MapView, type MapLine, type MapPoint } from './MapView';

export type RouteMapSight = { id: string; name: string; lng: number; lat: number; href: string };
export type RouteMapLine = { id: string; label: string; color: string; coords: [number, number][] };

/** A city's sights as pins, with each filmed route as a line. Picking a route highlights it. */
export function RouteMap({ sights, routes, label, allLabel }: { sights: RouteMapSight[]; routes: RouteMapLine[]; label: string; allLabel: string }) {
  const [pick, setPick] = useState<string | null>(null);
  const points: MapPoint[] = useMemo(() => sights.map((s) => ({ id: s.id, lng: s.lng, lat: s.lat, ariaLabel: s.name, href: s.href, size: 14, label: s.name })), [sights]);
  const lines: MapLine[] = useMemo(() => routes.map((r) => ({
    id: r.id, coords: r.coords, color: r.color, width: pick === r.id ? 5 : 3,
    opacity: pick == null || pick === r.id ? 0.85 : 0.15, dashed: pick !== r.id,
  })), [routes, pick]);
  return (
    <div className="flex flex-col gap-3">
      <MapView points={points} lines={lines} fitKey="city" label={label} className="h-[420px]" maxFitZoom={12.5} />
      <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
        <button type="button" aria-pressed={pick == null} onClick={() => setPick(null)}
          className={`h-9 px-3.5 rounded-full text-sm font-semibold border ${pick == null ? 'bg-cobalt text-white border-cobalt' : 'bg-white border-line'}`}>{allLabel}</button>
        {routes.map((r) => (
          <button key={r.id} type="button" aria-pressed={pick === r.id} onClick={() => setPick(pick === r.id ? null : r.id)}
            className={`h-9 px-3.5 rounded-full text-sm font-semibold border inline-flex items-center gap-2 max-w-full ${pick === r.id ? 'bg-ink text-white border-ink' : 'bg-white border-line'}`}>
            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: r.color }} />
            <span className="truncate max-w-[260px]">{r.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
