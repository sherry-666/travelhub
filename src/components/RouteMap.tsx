'use client';
import { useMemo, useState } from 'react';
import { MapView, type MapPoint } from './MapView';

export type RouteMapSight = { id: string; name: string; lng: number; lat: number; href: string };
/** A video filmed in the city and the places (POI ids) it features here. */
export type RouteMapVideo = { id: string; label: string; color: string; poiIds: string[] };

/** With more videos than this, a drop-down replaces the row of buttons. */
const MAX_BUTTONS = 6;

/** The places around the middle of the city, without the few far from the rest (a day trip out of town). */
function core(sights: RouteMapSight[]) {
  if (sights.length < 5) return sights;
  const middle = (list: number[]) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
  const lng = middle(sights.map((s) => s.lng)), lat = middle(sights.map((s) => s.lat));
  const km = sights.map((s) => 111 * Math.hypot(s.lat - lat, (s.lng - lng) * Math.cos((lat * Math.PI) / 180)));
  const limit = Math.max(8, middle(km) * 2.5);
  return sights.filter((_, i) => km[i] <= limit);
}

/**
 * A city's places as pins. Picking a video highlights the places it features; nothing joins
 * the pins, because an edited video's order is not a travel route.
 */
export function RouteMap({ sights, videos, label, allLabel }: { sights: RouteMapSight[]; videos: RouteMapVideo[]; label: string; allLabel: string }) {
  const [pick, setPick] = useState<string | null>(null);
  const picked = useMemo(() => videos.find((v) => v.id === pick), [videos, pick]);
  const inView = useMemo(() => (picked ? sights.filter((s) => picked.poiIds.includes(s.id)) : core(sights))
    .map((s): [number, number] => [s.lng, s.lat]), [sights, picked]);
  const points: MapPoint[] = useMemo(() => sights.map((s) => {
    const on = !picked || picked.poiIds.includes(s.id);
    return {
      id: s.id, lng: s.lng, lat: s.lat, ariaLabel: s.name, href: s.href, label: on ? s.name : undefined,
      size: picked && on ? 16 : on ? 14 : 10, color: picked ? (on ? picked.color : '#C5D3E8') : undefined,
    };
  }), [sights, picked]);
  return (
    <div className="flex flex-col gap-3">
      <MapView points={points} fitKey={pick ?? 'city'} fitTo={inView} label={label} className="h-[420px]" maxFitZoom={12.5} />
      {videos.length > MAX_BUTTONS ? (
        <div className="flex items-center gap-2.5 max-w-full">
          <span aria-hidden="true" className="w-3 h-3 rounded-full shrink-0" style={{ background: picked?.color ?? '#1F4FA8' }} />
          <select aria-label={label} value={pick ?? ''} onChange={(e) => setPick(e.target.value || null)}
            className="h-11 px-4 rounded-full bg-white border border-line text-base font-semibold text-ink min-w-0 w-full sm:w-auto sm:max-w-[520px]">
            <option value="">{allLabel}</option>
            {videos.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
          </select>
        </div>
      ) : videos.length > 0 && (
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
