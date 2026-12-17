'use client';
import { useRef, useState } from 'react';
import type { Dict } from '@/lib/i18n';
import type { VideoCardData } from '@/lib/view';
import { FootprintMap, type FpPlace, type FpRoute, type FpTrip } from './FootprintMap';
import { VideoGrid } from './VideoGrid';
import { SightGrid, type SightCardData } from './SightGrid';

const FIRST_PLACES = 12;

/**
 * Creator page body: footprint map, videos and places. Tapping a dot on the map filters the
 * videos and places to that dot's city instead of opening the city page.
 */
export function CreatorExplorer({ d, places, routes, trips, initialTrip, cities, cityLine, videos, sights }: {
  d: Dict; places: FpPlace[]; routes: FpRoute[]; trips: FpTrip[]; initialTrip: string | null;
  cities: { id: string; name: string }[]; cityLine: string;
  videos: (VideoCardData & { cityIds: string[]; tripId: string | null })[];
  sights: (SightCardData & { cityId: string; tripIds: string[] })[];
}) {
  const [city, setCity] = useState('all');
  const [trip, setTrip] = useState<string | null>(initialTrip);
  const tripName = trips.find((t) => t.id === trip)?.name;
  const [allPlaces, setAllPlaces] = useState(false);
  const videosRef = useRef<HTMLElement>(null);
  const cityName = cities.find((c) => c.id === city)?.name;

  const pickFromMap = (p: FpPlace) => {
    if (!p.cityId) return;
    setCity(p.cityId);
    videosRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const tripVideos = trip ? videos.filter((v) => v.tripId === trip) : videos;
  const shownSights = sights.filter((s) => (city === 'all' || s.cityId === city) && (!trip || s.tripIds.includes(trip)));
  const suffix = [tripName, cityName].filter(Boolean).join(' · ');
  const cut = !allPlaces && shownSights.length > FIRST_PLACES + 3;

  return (
    <>
      <section className="bg-white border border-line rounded-[28px] p-4 sm:p-5 flex flex-col gap-3" aria-labelledby="fp-h">
        <h2 id="fp-h" className="font-serif text-2xl">{d.creator.footprint}</h2>
        <p className="text-sm text-muted -mt-1">{d.creator.mapHint}</p>
        <FootprintMap label={d.creator.footprint} allLabel={d.creator.allTrips} inProgressLabel={d.common.inProgress} initialTrip={initialTrip}
          places={places} routes={routes} trips={trips} onPlaceClick={pickFromMap} selectedCity={city === 'all' ? null : city} onAll={() => setCity('all')} trip={trip} onTrip={setTrip} />
        <p className="text-[13px] text-muted">{cityLine}</p>
      </section>

      <section ref={videosRef} className="flex flex-col gap-4 scroll-mt-24" aria-labelledby="v-h">
        <h2 id="v-h" className="font-serif text-3xl">{suffix ? `${d.creator.videosTitle} · ${suffix}` : d.creator.videosTitle}</h2>
        <VideoGrid cards={tripVideos} d={d} cities={cities.length > 1 ? cities : undefined} city={city} onCity={setCity} />
      </section>

      {shownSights.length > 0 && (
        <section className="flex flex-col gap-4" aria-labelledby="pl-h">
          <h2 id="pl-h" className="font-serif text-3xl">{suffix ? `${d.creator.placesTitle} · ${suffix}` : d.creator.placesTitle}</h2>
          <SightGrid d={d} sights={cut ? shownSights.slice(0, FIRST_PLACES) : shownSights} />
          {cut && (
            <button type="button" onClick={() => setAllPlaces(true)}
              className="self-start h-10 px-4 rounded-full text-sm font-semibold border bg-white border-line hover:border-mist">
              {d.creator.showAllPlaces.replace('{n}', String(shownSights.length))}
            </button>
          )}
        </section>
      )}
    </>
  );
}
