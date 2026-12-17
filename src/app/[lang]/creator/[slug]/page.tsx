import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CreatorExplorer } from '@/components/CreatorExplorer';
import { Avatar, SampleTag } from '@/components/VideoCard';
import { videoCard } from '@/lib/cards';
import { getCity, getCreator, getFootprint, getRoute, getTripsByCreator, getVideosAtPoi, getVideosByCreator, loadData } from '@/lib/data';
import { getCityImage } from '@/lib/cityImages';
import { getTopDestinations } from '@/components/TopDestinations';
import { isApprox } from '@/lib/tags';
import { fmt, getDict, href, isLocale, tr } from '@/lib/i18n';

// Data comes from MongoDB through a cache that refreshes hourly (see src/lib/data.ts).
export const revalidate = 3600;

export async function generateMetadata({ params }: PageProps<'/[lang]/creator/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  await loadData();
  const c = getCreator(slug);
  return c ? { title: c.name } : {};
}

export default async function CreatorPage({ params, searchParams }: PageProps<'/[lang]/creator/[slug]'>) {
  const { lang, slug } = await params;
  await loadData();
  const c = getCreator(slug);
  if (!c || !isLocale(lang)) notFound();
  const d = getDict(lang);
  const videos = getVideosByCreator(c.id);
  const trips = getTripsByCreator(c.id);
  const fp = getFootprint(c.id);
  const cityIds = [...new Set(fp.map((x) => x.poi.cityId))];
  const q = await searchParams;
  const tripQ = typeof q.trip === 'string' && trips.some((t) => t.id === q.trip) ? q.trip : null;

  const tripsOfPoi = new Map<string, Set<string>>();
  const routes = videos.map((v) => {
    const r = getRoute(v.id);
    for (const s of r) { if (v.tripId) { const set = tripsOfPoi.get(s.poiId) ?? new Set(); set.add(v.tripId); tripsOfPoi.set(s.poiId, set); } }
    return { id: v.id, tripId: v.tripId, color: trips.find((t) => t.id === v.tripId)?.color ?? c.tint, coords: r.filter((s) => !isApprox(s.poi)).map((s) => [s.poi.lng, s.poi.lat] as [number, number]) };
  });

  // Places from this creator's videos, grouped by city: most visited across the site first
  // (number of videos on the site that stop there), then most filmed by this creator, then first seen.
  const videosAt = new Map<string, Set<string>>();
  const firstSeen = new Map<string, number>();
  [...videos].reverse().forEach((v, i) => getRoute(v.id).forEach((s, j) => {
    const set = videosAt.get(s.poiId) ?? new Set(); set.add(v.id); videosAt.set(s.poiId, set);
    if (!firstSeen.has(s.poiId)) firstSeen.set(s.poiId, i * 1000 + j);
  }));
  const siteVideos = (poiId: string) => new Set(getVideosAtPoi(poiId).map((x) => x.video.id)).size;
  const ranked = fp.map(({ poi }) => ({ poi, site: siteVideos(poi.id), mine: videosAt.get(poi.id)?.size ?? 0 }))
    .sort((a, b) => b.site - a.site || b.mine - a.mine || (firstSeen.get(a.poi.id) ?? 0) - (firstSeen.get(b.poi.id) ?? 0));
  // Cities in Top destinations order (most creators, then most videos across the site).
  const rank = new Map(getTopDestinations(Infinity).map((x, i) => [x.city.id, i]));
  const byFame = [...cityIds].sort((a, b) => (rank.get(a) ?? 1e9) - (rank.get(b) ?? 1e9));
  const cityCards = byFame.map((id) => {
    const city = getCity(id);
    const img = getCityImage(id);
    return {
      id, name: tr(city?.name, lang), zh: city?.zh ?? '', seal: city?.seal ?? '', tint: city?.tint ?? c.tint, href: href(lang, `/city/${id}`), intro: city ? tr(city.intro, lang) : '',
      img: img ? { src: img.src, alt: img.shows ?? '' } : undefined,
      places: ranked.filter(({ poi }) => poi.cityId === id).map(({ poi }) => ({
        id: poi.id, name: tr(poi.name, lang), zh: poi.zh, href: href(lang, `/sight/${poi.id}`), tripIds: [...(tripsOfPoi.get(poi.id) ?? [])],
      })),
    };
  });

  return (
    <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 flex flex-col gap-10">
      <nav aria-label="Breadcrumb" className="text-sm text-muted"><Link href={href(lang, '/creators')}>{d.nav.creators}</Link> / {c.name}</nav>
      <header className="flex flex-wrap items-center gap-5">
        <Avatar initials={c.initials} tint={c.tint} src={c.avatar} size={84} />
        <div className="flex flex-col gap-1.5 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3"><h1 className="font-serif text-[40px] leading-none">{c.name}</h1>{c.sample && <SampleTag d={d} />}</div>
          <p className="text-muted max-w-[70ch]">{c.bio}</p>
          <p className="text-sm text-muted-2">{d.langName[c.language]} · {fmt(d.common.videos, { n: videos.length })} · {fmt(d.creator.placesVisited, { n: fp.length, c: cityIds.length })}</p>
        </div>
      </header>

      <CreatorExplorer d={d} initialTrip={tripQ}
        places={[
          ...fp.filter(({ poi }) => !isApprox(poi)).map(({ poi, visits }) => ({ id: poi.id, name: tr(poi.name, lang), lng: poi.lng, lat: poi.lat, visits, href: href(lang, `/sight/${poi.id}`), tripIds: [...(tripsOfPoi.get(poi.id) ?? [])], cityId: poi.cityId })),
          // Places without an exact spot show as one marker per city.
          ...[...new Set(fp.filter(({ poi }) => isApprox(poi)).map(({ poi }) => poi.cityId))].map((cid) => {
            const city = getCity(cid)!;
            const here = fp.filter(({ poi }) => isApprox(poi) && poi.cityId === cid);
            return { id: `city-${cid}`, name: fmt(d.common.approxArea, { city: tr(city.name, lang) }), lng: city.lng, lat: city.lat, visits: here.length,
              href: href(lang, `/city/${cid}`), tripIds: [...new Set(here.flatMap(({ poi }) => [...(tripsOfPoi.get(poi.id) ?? [])]))], cityId: cid };
          }),
        ]}
        routes={routes}
        trips={trips.map((t) => ({ id: t.id, name: tr(t.name, lang), color: t.color, inProgress: t.inProgress, count: videos.filter((v) => v.tripId === t.id).length }))}
        cities={cityIds.map((id) => ({ id, name: tr(getCity(id)?.name, lang) }))}
        cityLine={`${cityIds.map((id) => tr(getCity(id)?.name, lang)).join(' · ')} — ${d.common.straightLines}`}
        videos={videos.map((v) => ({ ...videoCard(v, lang), tripId: v.tripId, cityIds: [...new Set([...v.cityIds, ...getRoute(v.id).map((s) => s.poi.cityId)])] }))}
        cityCards={cityCards} />
    </main>
  );
}
