'use client';
import { useMemo, useState } from 'react';
import { MapView, type MapLine, type MapPoint } from './MapView';

export type FpPlace = { id: string; name: string; lng: number; lat: number; visits: number; href: string; tripIds: string[] };
export type FpRoute = { id: string; tripId: string | null; color: string; coords: [number, number][] };
export type FpTrip = { id: string; name: string; color: string; inProgress: boolean; count: number };

export function FootprintMap({ places, routes, trips, initialTrip, label, allLabel, inProgressLabel }: {
  places: FpPlace[]; routes: FpRoute[]; trips: FpTrip[]; initialTrip: string | null; label: string; allLabel: string; inProgressLabel: string;
}) {
  const [trip, setTrip] = useState<string | null>(initialTrip);
  const points: MapPoint[] = useMemo(() => places
    .filter((p) => trip == null || p.tripIds.includes(trip))
    .map((p) => ({ id: p.id, lng: p.lng, lat: p.lat, ariaLabel: p.name, href: p.href, size: Math.min(22, 10 + p.visits * 4),
      color: trip ? trips.find((t) => t.id === trip)?.color : '#1F4FA8' })), [places, trip, trips]);
  const lines: MapLine[] = useMemo(() => routes
    .filter((r) => trip == null || r.tripId === trip)
    .map((r) => ({ id: r.id, coords: r.coords, color: r.color, width: 3, opacity: 0.8 })), [routes, trip]);
  return (
    <div className="flex flex-col gap-3">
      <MapView points={points} lines={lines} fitKey={trip ?? 'all'} label={label} className="h-[440px]" maxFitZoom={12} />
      <div role="group" aria-label={label} className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={trip == null} onClick={() => setTrip(null)}
          className={`h-10 px-4 rounded-full text-sm font-semibold border ${trip == null ? 'bg-cobalt text-white border-cobalt' : 'bg-white border-line'}`}>{allLabel}</button>
        {trips.map((t) => (
          <button key={t.id} type="button" aria-pressed={trip === t.id} onClick={() => setTrip(t.id)}
            className={`h-10 px-4 rounded-full text-sm font-semibold border inline-flex items-center gap-2 ${trip === t.id ? 'bg-ink text-white border-ink' : 'bg-white border-line'}`}>
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: t.color }} />{t.name} · {t.count}
            {t.inProgress && <span className="text-[11px] font-bold uppercase tracking-wide opacity-80">{inProgressLabel}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
