import type { Metadata } from 'next';
import Link from 'next/link';
import { Heart } from '@/components/account/Heart';
import { creatorItem } from '@/components/account/items';
import { notFound } from 'next/navigation';
import { CreatorExplorer } from '@/components/CreatorExplorer';
import { CreatorCover } from '@/components/CreatorCover';
import { cityScene, creatorProfile, videoCities } from '@/lib/creatorProfiles';
import { videoCard } from '@/lib/cards';
import { getCity, getCreator, getRoute, getTripsByCreator, getVideosByCreator, loadData } from '@/lib/data';
import { getCityImage } from '@/lib/cityImages';
import { getTopDestinations } from '@/components/TopDestinations';
import { isApprox, poiTags } from '@/lib/tags';
import { fmt, getDict, href, isLocale, placesLabel, tr } from '@/lib/i18n';
import { clip, pageMeta } from '@/lib/seo';

// Data comes from MongoDB through an in-memory cache (see src/lib/data.ts).
export const revalidate = 3600;

export async function generateMetadata({ params }: PageProps<'/[lang]/creator/[slug]'>): Promise<Metadata> {
  const { lang, slug } = await params;
  await loadData();
  const c = getCreator(slug);
  if (!c || !isLocale(lang)) return {};
  const d = getDict(lang);
  const p = creatorProfile(c);
  const counts = [
    p.videoCount === 1 ? d.creator.video : fmt(d.common.videos, { n: p.videoCount }),
    placesLabel(d, p.placeCount),
    p.cityIds.length === 1 ? d.creator.city : fmt(d.creator.cityCount, { n: p.cityIds.length }),
  ].join(' · ');
  return pageMeta(lang, `/creator/${encodeURIComponent(c.id)}`, {
    title: c.name,
    // Creator bios exist only in English.
    description: clip([d.lists.creatorsSub, `${counts}.`, lang === 'en' ? c.bio : ''].filter(Boolean).join(' '), 260),
    type: 'profile',
    image: { url: `/creators/covers/${p.cover}.webp`, alt: c.name },
  });
}

export default async function CreatorPage({ params, searchParams }: PageProps<'/[lang]/creator/[slug]'>) {
  const { lang, slug } = await params;
  await loadData();
  const c = getCreator(slug);
  if (!c || !isLocale(lang)) notFound();
  const d = getDict(lang);
  const videos = getVideosByCreator(c.id);
  const profile = creatorProfile(c);
  const trips = getTripsByCreator(c.id).filter(t => videos.some(v => v.tripId === t.id));
  const q = await searchParams;
  const tripQ = typeof q.trip === 'string' && trips.some(t => t.id === q.trip) ? q.trip : null;
  const cards = videos.map(v => ({
    ...videoCard(v, lang), tripId: v.tripId, cityIds: videoCities(v),
    stops: getRoute(v.id).map(({ seq, poi, startSec }) => ({
      seq, poiId: poi.id, cityId: poi.cityId, name: tr(poi.name, lang), zh: poi.zh, startSec,
      href: href(lang, `/sight/${poi.id}`), tags: poiTags(poi),
    })),
  }));
  const requestedCity = typeof q.city === 'string' ? q.city : '';
  const cityQ = cards.some(v => (!tripQ || v.tripId === tripQ) && v.cityIds.includes(requestedCity)) ? requestedCity : null;
  const tab = q.tab === 'videos' || q.tab === 'cities' || q.tab === 'journeys' ? q.tab : tripQ ? 'journeys' : 'cities';

  // One marker per city, at the city centre. A city's places (exact or approximate) used to get a dot
  // each, so a city with several mapped places showed a cluster of overlapping dots. Tapping the city's
  // one dot filters the page to that city. `visits` is the number of videos filmed there (sets dot size).
  const markers = new Map<string, { cityId: string; name: string; lat: number; lng: number; visits: number; tripIds: Set<string> }>();
  const routes = videos.map((video, index) => {
    const route = getRoute(video.id);
    const coords: [number, number][] = route.filter(({ poi }) => !isApprox(poi)).map(({ poi }) => [poi.lng, poi.lat]);
    const cityIds = new Set([...cards[index].cityIds, ...route.map(s => s.poi.cityId)]);
    for (const id of cityIds) {
      const city = getCity(id);
      if (!city) continue;
      const marker = markers.get(id) ?? {
        cityId: id, name: tr(city.name, lang), lng: city.lng, lat: city.lat, visits: 0, tripIds: new Set<string>(),
      };
      marker.visits++;
      if (video.tripId) marker.tripIds.add(video.tripId);
      markers.set(id, marker);
    }
    const color = trips.find(t => t.id === video.tripId)?.color ?? c.tint;
    return { id: video.id, tripId: video.tripId, color, coords };
  });
  const places = [...markers].map(([id, marker]) => ({ ...marker, id, tripIds: [...marker.tripIds] }));

  // Match the site's Top destinations order, including cities listed on a video without exact stops.
  const rank = new Map(getTopDestinations(Infinity).map((x, i) => [x.city.id, i]));
  const cityCards = profile.cityIds.map(id => {
    const city = getCity(id)!;
    return {
      id, name: tr(city.name, lang), zh: city.zh, tint: city.tint, href: href(lang, `/city/${id}`),
      intro: tr(city.intro, lang), img: getCityImage(id)?.src ?? cityScene(id),
    };
  }).sort((a, b) => (rank.get(a.id) ?? Infinity) - (rank.get(b.id) ?? Infinity));

  return (
    <main className="max-w-[1200px] mx-auto px-4 sm:px-6 pb-10">
      <nav aria-label="Breadcrumb" className="text-sm text-muted py-4"><Link href={href(lang, '/creators')}>{d.nav.creators}</Link> / {c.name}</nav>
      <header className="mb-5 rounded-card border border-line bg-white overflow-hidden">
        <CreatorCover c={profile} d={d} profile />
        <div className="px-4 py-4 sm:px-7 flex flex-col gap-2.5">
          <div className="flex gap-1.5 flex-wrap items-center text-[13px] font-semibold text-cobalt-dark">
            {profile.styles.map(style => <span key={style} className="bg-ground rounded-full px-2.5 py-1">{d.creator.styles[style]}</span>)}
            <span className="text-muted font-medium">{d.langName[c.language]}</span>
            <Heart item={creatorItem(c.id)} label={c.name} small className="ml-auto -my-2 -mr-2" />
          </div>
          {c.bio && <p className="text-muted text-[15px] leading-relaxed max-w-[85ch]">{c.bio}</p>}
        </div>
      </header>

      <CreatorExplorer d={d} initialTrip={tripQ} initialCity={cityQ} initialTab={tab}
        places={places}
        routes={routes}
        trips={trips.map((t) => ({ id: t.id, name: tr(t.name, lang), color: t.color, inProgress: t.inProgress, count: videos.filter((v) => v.tripId === t.id).length }))}
        videos={cards} cityCards={cityCards} />
    </main>
  );
}
