'use client';
import { useMemo, useState } from 'react';
import { MapView, type MapPoint } from './MapView';

export type RouteMapSight = { id: string; name: string; lng: number; lat: number; href: string };
/** A video filmed in the city and the places (POI ids) it features here. */
export type RouteMapVideo = { id: string; label: string; color: string; poiIds: string[] };

/**
 * A city's places as pins. Picking a video highlights the places it features; nothing joins
 * the pins, because an edited video's order is not a travel route.
 */
export function RouteMap({ sights, videos, label, allLabel }: { sights: RouteMapSight[]; videos: RouteMapVideo[]; label: string; allLabel: string }) {
  const [pick, setPick] = useState<string | null>(null);
  const picked = videos.find((v) => v.id === pick);
  const points: MapPoint[] = useMemo(() => sights.map((s) => {
    const on = !picked || picked.poiIds.includes(s.id);
    return {
      id: s.id, lng: s.lng, lat: s.lat, ariaLabel: s.name, href: s.href, label: on ? s.name : undefined,
      size: picked && on ? 16 : on ? 14 : 10, color: picked ? (on ? picked.color : '#C5D3E8') : undefined,
    };
  }), [sights, picked]);
  return (
    <div className="flex flex-col gap-3">
      <MapView points={points} fitKey="city" label={label} className="h-[420px]" maxFitZoom={12.5} />
      {videos.length > 0 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
          <button type="button" aria-pressed={pick == null} onClick={() => setPick(null)}
            className={`h-9 px-3.5 rounded-full text-sm font-semibold border ${pick == null ? 'bg-cobalt text-white border-cobalt' : 'bg-white border-line'}`}>{allLabel}</button>
          {videos.map((r) => (
            <button key={r.id} type="button" aria-pressed={pick === r.id} onClick={() => setPick(pick === r.id ? null : r.id)}
              className={`h-9 px-3.5 rounded-full text-sm font-semibold border inline-flex items-center gap-2 max-w-full ${pick === r.id ? 'bg-ink text-white border-ink' : 'bg-white border-line'}`}>
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: r.color }} />
              <span className="truncate max-w-[260px]">{r.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
