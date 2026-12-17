'use client';
import Link from 'next/link';
import { useRef, useState } from 'react';
import type { Dict } from '@/lib/i18n';
import { FootprintMap, type FpPlace, type FpRoute, type FpTrip } from './FootprintMap';
import { VideoGrid } from './VideoGrid';
import { CityVisitCards, type CityVisitCard } from './CityVisitCards';
import { CreatorJourneys, type JourneyVideo } from './CreatorJourneys';

type Tab = 'cities' | 'journeys' | 'videos';

export function CreatorExplorer({ d, places, routes, trips, initialTrip, initialCity, initialTab, videos, cityCards }: {
  d: Dict; places: FpPlace[]; routes: FpRoute[]; trips: FpTrip[]; initialTrip: string | null;
  initialCity: string | null; initialTab: Tab; videos: JourneyVideo[]; cityCards: CityVisitCard[];
}) {
  const [{ tab, city, trip }, setView] = useState({ tab: initialTab, city: initialCity, trip: initialTrip });
  const panel = useRef<HTMLElement>(null);
  const t = d.creator;
  const tabs = { cities: t.cities, journeys: t.journeys, videos: t.videosTitle };
  const tripVideos = trip ? videos.filter(v => v.tripId === trip) : videos;
  const cityVideos = city ? tripVideos.filter(v => v.cityIds.includes(city)) : tripVideos;
  const videoCount = (id: string) => tripVideos.filter(v => v.cityIds.includes(id)).length;
  const cities = cityCards.filter(c => videoCount(c.id)).map(c => {
    if (c.img) return c;
    // Give preference to a video filmed entirely in this city.
    const local = tripVideos.filter(v => v.cityIds.includes(c.id) && v.youtubeVideoId);
    const youtube = (local.find(v => v.cityIds.length === 1) ?? local[0])?.youtubeVideoId;
    return { ...c, img: youtube ? `https://i.ytimg.com/vi/${encodeURIComponent(youtube)}/hqdefault.jpg` : undefined };
  });
  const selected = cities.find(c => c.id === city);
  const series = trips.find(t => t.id === trip);

  function change(next: { tab: Tab; city: string | null; trip: string | null }, scroll = false) {
    setView(next);
    const url = new URL(window.location.href);
    for (const [key, value] of Object.entries(next)) {
      if (value) url.searchParams.set(key, value); else url.searchParams.delete(key);
    }
    window.history.replaceState(null, '', url);
    if (scroll) panel.current?.scrollIntoView({ block: 'start' });
  }

  return (
    <div className="flex flex-col gap-5">
      {places.length > 0 && <section className="bg-white border border-line rounded-card p-3 sm:p-5 flex flex-col gap-3" aria-labelledby="fp-h">
        <h2 id="fp-h" className="font-serif text-2xl">{t.footprint}</h2>
        <p className="text-sm text-muted -mt-2">{t.mapHint}</p>
        <FootprintMap label={t.footprint} allLabel={d.common.viewAll} inProgressLabel={d.common.inProgress}
          places={places} routes={routes} trips={trips} selectedCity={city} trip={trip}
          onPlaceClick={p => change({ city: p.cityId, trip, tab }, true)}
          onTrip={id => change({ trip: id, city: null, tab: id ? 'journeys' : tab })} />
        {routes.some(r => (!trip || r.tripId === trip) && r.coords.length > 1) && <p className="text-xs text-muted">{d.common.straightLines}</p>}
      </section>}

      <section ref={panel} className="scroll-mt-32 flex flex-col gap-4">
        <div className="grid grid-cols-3 border-b border-line" role="group" aria-label={t.footprint}>
          {(Object.keys(tabs) as Tab[]).map(key => (
            <button key={key} type="button" aria-pressed={tab === key} onClick={() => change({ tab: key, trip, city })}
              className={`min-h-12 text-sm sm:text-base font-semibold border-b-[3px] ${key === tab ? 'border-cobalt text-cobalt' : 'border-transparent text-muted hover:text-ink'}`}>
              {tabs[key]}
            </button>
          ))}
        </div>
        {(selected || series) && <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif text-2xl">{[series?.name, selected?.name].filter(Boolean).join(' · ')}</h2>
          <button className="rounded-full px-3 min-h-10 text-cobalt text-sm font-semibold bg-white border border-line" type="button"
            onClick={() => change({ tab, city: null, trip: null }, true)}>{!series && selected ? t.allCities : t.reset} ×</button>
        </div>}

        {tab === 'cities' && !selected && <CityVisitCards key={trip} cards={cities} d={d} videoCount={videoCount}
          onPick={id => change({ city: id, tab, trip }, true)} />}

        {tab === 'cities' && selected && (
          <div className="rounded-card bg-white overflow-hidden border border-line flex flex-col sm:flex-row">
            {selected.img && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={selected.img} alt="" onError={e => { e.currentTarget.style.display = 'none'; }} className="h-32 sm:h-auto sm:w-1/3 sm:max-h-60 object-cover" />
            )}
            <div className="p-4 flex flex-col justify-center items-start gap-2">
              <p className="text-[15px] text-muted line-clamp-3">{selected.intro}</p>
              <Link className="text-sm font-semibold" href={selected.href}>{d.home.openGuide} →</Link>
            </div>
          </div>
        )}

        {tab === 'videos' ? (
          <VideoGrid cards={tripVideos} d={d} cities={cities.length > 1 ? cities : undefined} city={city ?? 'all'}
            onCity={id => change({ city: id === 'all' ? null : id, tab, trip })} rows={2} />
        ) : (tab === 'journeys' || selected) && (
          <CreatorJourneys key={city} videos={cityVideos} city={city} trips={trips} d={d}
            selectedSeries={series?.name} photos={new Map(cityCards.map(c => [c.id, c.img]))} />
        )}
      </section>
    </div>
  );
}
