'use client';
import { useMemo, useState } from 'react';
import { MapView, type MapLine, type MapPoint } from './MapView';

export type FpPlace = { id: string; name: string; lng: number; lat: number; visits: number; href: string; tripIds: string[]; cityId?: string };
export type FpRoute = { id: string; tripId: string | null; color: string; coords: [number, number][] };
export type FpTrip = { id: string; name: string; color: string; inProgress: boolean; count: number };

export function FootprintMap({ places, routes, trips, initialTrip, label, allLabel, inProgressLabel, onPlaceClick, selectedCity, onAll, trip: tripProp, onTrip }: {
  places: FpPlace[]; routes: FpRoute[]; trips: FpTrip[]; initialTrip: string | null; label: string; allLabel: string; inProgressLabel: string;
  /** When set, tapping a dot calls this with the place instead of opening its page. */
  onPlaceClick?: (p: FpPlace) => void;
  /** Dots outside this city are drawn faded. */
  selectedCity?: string | null;
  /** Called when "All" is pressed, so a city filter outside the map can be cleared too. */
  onAll?: () => void;
  /** Pass both to control the trip filter from outside (so it can filter a video list too). */
  trip?: string | null; onTrip?: (trip: string | null) => void;
}) {
  const [ownTrip, setOwnTrip] = useState<string | null>(initialTrip);
  const trip = tripProp !== undefined ? tripProp : ownTrip;
  const setTrip = onTrip ?? setOwnTrip;
  const points: MapPoint[] = useMemo(() => places
    .filter((p) => trip == null || p.tripIds.includes(trip))
    .map((p) => {
      const faded = !!selectedCity && p.cityId !== selectedCity;
      return { id: p.id, lng: p.lng, lat: p.lat, ariaLabel: p.name, href: p.href, size: Math.min(22, 10 + p.visits * 4),
        color: faded ? '#B7C7DF' : trip ? trips.find((t) => t.id === trip)?.color : '#1F4FA8', active: !!selectedCity && !faded };
    }), [places, trip, trips, selectedCity]);
  const onPointClick = useMemo(() => onPlaceClick && ((id: string) => {
    const p = places.find((x) => x.id === id);
    if (p) onPlaceClick(p);
  }), [onPlaceClick, places]);
  const lines: MapLine[] = useMemo(() => routes
    .filter((r) => trip == null || r.tripId === trip)
    .map((r) => ({ id: r.id, coords: r.coords, color: r.color, width: 3, opacity: 0.8 })), [routes, trip]);
  return (
    <div className="flex flex-col gap-3">
      <MapView points={points} lines={lines} fitKey={trip ?? 'all'} label={label} className="h-[440px]" maxFitZoom={12} onPointClick={onPointClick} />
      <div role="group" aria-label={label} className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={trip == null && !selectedCity} onClick={() => { setTrip(null); onAll?.(); }}
          className={`h-10 px-4 rounded-full text-sm font-semibold border ${trip == null && !selectedCity ? 'bg-cobalt text-white border-cobalt' : 'bg-white border-line'}`}>{allLabel}</button>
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
