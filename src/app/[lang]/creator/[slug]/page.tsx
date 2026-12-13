import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FootprintMap } from '@/components/FootprintMap';
import { VideoGrid } from '@/components/VideoGrid';
import { Avatar, SampleTag } from '@/components/VideoCard';
import { videoCard } from '@/lib/cards';
import { getCity, getCreator, getFootprint, getRoute, getTripsByCreator, getVideosByCreator, loadData } from '@/lib/data';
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

      <section className="bg-white border border-line rounded-[28px] p-4 sm:p-5 flex flex-col gap-3" aria-labelledby="fp-h">
        <h2 id="fp-h" className="font-serif text-2xl">{d.creator.footprint}</h2>
        <FootprintMap label={d.creator.footprint} allLabel={d.creator.allTrips} inProgressLabel={d.common.inProgress} initialTrip={tripQ}
          places={[
            ...fp.filter(({ poi }) => !isApprox(poi)).map(({ poi, visits }) => ({ id: poi.id, name: tr(poi.name, lang), lng: poi.lng, lat: poi.lat, visits, href: href(lang, `/sight/${poi.id}`), tripIds: [...(tripsOfPoi.get(poi.id) ?? [])] })),
            // Places without an exact spot show as one marker per city.
            ...[...new Set(fp.filter(({ poi }) => isApprox(poi)).map(({ poi }) => poi.cityId))].map((cid) => {
              const city = getCity(cid)!;
              const here = fp.filter(({ poi }) => isApprox(poi) && poi.cityId === cid);
              return { id: `city-${cid}`, name: fmt(d.common.approxArea, { city: tr(city.name, lang) }), lng: city.lng, lat: city.lat, visits: here.length,
                href: href(lang, `/city/${cid}`), tripIds: [...new Set(here.flatMap(({ poi }) => [...(tripsOfPoi.get(poi.id) ?? [])]))] };
            }),
          ]}
          routes={routes}
          trips={trips.map((t) => ({ id: t.id, name: tr(t.name, lang), color: t.color, inProgress: t.inProgress, count: videos.filter((v) => v.tripId === t.id).length }))} />
        <p className="text-[13px] text-muted">{cityIds.map((id) => tr(getCity(id)?.name, lang)).join(' · ')} — {d.common.straightLines}</p>
      </section>

      <section className="flex flex-col gap-4" aria-labelledby="v-h">
        <h2 id="v-h" className="font-serif text-3xl">{d.creator.videosTitle}</h2>
        <VideoGrid cards={videos.map((v) => videoCard(v, lang))} d={d} />
      </section>
    </main>
  );
}
