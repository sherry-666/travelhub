'use client';
import { useRef, useState } from 'react';
import type { Dict } from '@/lib/i18n';
import type { VideoCardData } from '@/lib/view';
import { FootprintMap, type FpPlace, type FpRoute, type FpTrip } from './FootprintMap';
import { VideoGrid } from './VideoGrid';
import { CityVisitCards, type CityVisitCard } from './CityVisitCards';

/**
 * Creator page body: footprint map, videos and the cities they visited. Tapping a dot on the map
 * filters the videos and city cards to that dot's city instead of opening the city page.
 */
export function CreatorExplorer({ d, places, routes, trips, initialTrip, cities, cityLine, videos, cityCards }: {
  d: Dict; places: FpPlace[]; routes: FpRoute[]; trips: FpTrip[]; initialTrip: string | null;
  cities: { id: string; name: string }[]; cityLine: string;
  videos: (VideoCardData & { cityIds: string[]; tripId: string | null })[];
  cityCards: CityVisitCard[];
}) {
  const [city, setCity] = useState('all');
  const [trip, setTrip] = useState<string | null>(initialTrip);
  const tripName = trips.find((t) => t.id === trip)?.name;
  const videosRef = useRef<HTMLElement>(null);
  const cityName = cities.find((c) => c.id === city)?.name;

  const pickFromMap = (p: FpPlace) => {
    if (!p.cityId) return;
    setCity(p.cityId);
    videosRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const tripVideos = trip ? videos.filter((v) => v.tripId === trip) : videos;
  const videoCount = (cid: string) => tripVideos.filter((v) => v.cityIds.includes(cid)).length;
  const shownCities = cityCards.filter((c) => (city === 'all' || c.id === city)
    && (!trip || videoCount(c.id) > 0 || c.places.some((p) => p.tripIds.includes(trip))));
  const suffix = [tripName, cityName].filter(Boolean).join(' · ');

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
        <VideoGrid cards={tripVideos} d={d} cities={cities.length > 1 ? cities : undefined} city={city} onCity={setCity} rows={2} />
      </section>

      {shownCities.length > 0 && (
        <section className="flex flex-col gap-4" aria-labelledby="cv-h">
          <h2 id="cv-h" className="font-serif text-3xl">{tripName ? `${d.creator.citiesVisited} · ${tripName}` : d.creator.citiesVisited}</h2>
          <CityVisitCards cards={shownCities} videoCount={videoCount} trip={trip} d={d} rows={2} resetKey={`${trip ?? ''}|${city}`} />
        </section>
      )}
    </>
  );
}
