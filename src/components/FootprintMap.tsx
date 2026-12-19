'use client';
import { useMemo } from 'react';
import { MapView, type MapPoint } from './MapView';

export type FpPlace = { id: string; name: string; lng: number; lat: number; visits: number; tripIds: string[]; cityId: string };
export type FpRoute = { id: string; tripId: string | null; color: string; coords: [number, number][] };
export type FpTrip = { id: string; name: string; color: string; inProgress: boolean; count: number };

export function FootprintMap({ places, trips, label, allLabel, inProgressLabel, onPlaceClick, selectedCity, trip, onTrip }: {
  places: FpPlace[]; routes: FpRoute[]; trips: FpTrip[]; label: string; allLabel: string; inProgressLabel: string;
  onPlaceClick: (p: FpPlace) => void; selectedCity: string | null;
  trip: string | null; onTrip: (trip: string | null) => void;
}) {
  const points: MapPoint[] = useMemo(() => places
    .filter((p) => trip == null || p.tripIds.includes(trip))
    .map((p) => {
      const faded = !!selectedCity && p.cityId !== selectedCity;
      return { id: p.id, lng: p.lng, lat: p.lat, ariaLabel: p.name, size: Math.min(22, 10 + p.visits * 4),
        color: faded ? '#B7C7DF' : trip ? trips.find((t) => t.id === trip)?.color : '#1F4FA8', active: !!selectedCity && !faded };
    }), [places, trip, trips, selectedCity]);
  const onPointClick = useMemo(() => (id: string) => {
    const p = places.find((x) => x.id === id);
    if (p) onPlaceClick(p);
  }, [onPlaceClick, places]);
  // Places only: no lines between them. Videos are edited and posted out of order, so joining
  // places (or videos by date) would invent a travel route. The `routes` prop is no longer drawn.
  return (
    <div className="flex flex-col gap-3">
      <MapView points={points} fitKey={trip ?? 'all'} label={label} className="h-[300px] sm:h-[350px] lg:h-[410px]" maxFitZoom={12} onPointClick={onPointClick} />
      {trips.length > 0 && <div role="group" aria-label={label} className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={trip == null && !selectedCity} onClick={() => onTrip(null)}
          className={`h-10 px-4 rounded-full text-sm font-semibold border ${trip == null && !selectedCity ? 'bg-cobalt text-white border-cobalt' : 'bg-white border-line'}`}>{allLabel}</button>
        {trips.map((t) => (
          <button key={t.id} type="button" aria-pressed={trip === t.id} onClick={() => onTrip(t.id)}
            className={`min-h-10 py-2 px-4 rounded-full text-sm font-semibold border inline-flex flex-wrap items-center gap-2 ${trip === t.id ? 'bg-ink text-white border-ink' : 'bg-white border-line'}`}>
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: t.color }} />{t.name} · {t.count}
            {t.inProgress && <span className="text-[11px] font-bold uppercase tracking-wide opacity-80">{inProgressLabel}</span>}
          </button>
        ))}
      </div>}
    </div>
  );
}
