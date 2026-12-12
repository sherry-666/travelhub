import Link from 'next/link';
import { notFound } from 'next/navigation';
import { HomeExplorer, type ActiveTrip, type CityPin, type RecentPin } from '@/components/HomeExplorer';
import { CityTile } from '@/components/CityTile';
import { videoCard } from '@/lib/cards';
import { getActiveTrips, getCities, getCity, getPoisByCity, getRecentVideos, getRoute, getVideos, getVideosByCity, stats } from '@/lib/data';
import { fmt, getDict, href, isLocale, tr } from '@/lib/i18n';

// Sample videos are dated relative to now, so refresh the page data hourly.
export const revalidate = 3600;

export default async function Home({ params }: PageProps<'/[lang]'>) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const d = getDict(lang);
  const s = stats();

  // Pin each recent video where it ends (its last stop). The browser trims to 7 days.
  const recent: RecentPin[] = getRecentVideos(8).flatMap((v) => {
    const last = getRoute(v.id).at(-1);
    return last ? [{ card: videoCard(v, lang), lng: last.poi.lng, lat: last.poi.lat, placeName: tr(last.poi.name, lang) }] : [];
  });
  const trips: ActiveTrip[] = getActiveTrips().map(({ trip, creator, cityIds }) => ({
    id: trip.id, name: tr(trip.name, lang), color: trip.color, creatorName: creator.name,
    coords: cityIds.map((id) => { const c = getCity(id)!; return [c.lng, c.lat] as [number, number]; }),
  }));
  const cities = getCities();
  const cityPins: CityPin[] = cities.map((c) => ({
    id: c.id, name: tr(c.name, lang), zh: c.zh, lng: c.lng, lat: c.lat, href: href(lang, `/city/${c.id}`),
    tagline: tr(c.tagline, lang), sights: getPoisByCity(c.id).length, routes: getVideosByCity(c.id).length,
  }));
  const newest = getVideos().slice(0, 8).map((v) => videoCard(v, lang));
  const firstChengdu = getVideosByCity('chengdu')[0];

  return (
    <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-10 flex flex-col gap-10">
      <section className="grid gap-6 lg:grid-cols-[1.3fr_1fr] items-end">
        <div className="flex flex-col gap-4">
          <p className="text-sm font-semibold text-cobalt tracking-wide">{fmt(d.home.eyebrow, s)}</p>
          <h1 className="font-serif text-[40px] sm:text-[56px] leading-[1.05] text-ink">{d.home.title}</h1>
          <p className="text-lg text-muted max-w-[60ch]">{d.home.lede}</p>
        </div>
        <div className="flex flex-wrap gap-3 lg:justify-end">
          <Link href={href(lang, '/city/chengdu')} className="h-12 px-6 inline-flex items-center rounded-full bg-cobalt text-white font-semibold no-underline hover:bg-cobalt-dark hover:text-white">{d.home.explore}</Link>
          {firstChengdu && (
            <Link href={href(lang, `/video/${firstChengdu.id}`)} className="h-12 px-6 inline-flex items-center rounded-full border-2 border-cobalt text-cobalt font-semibold no-underline hover:bg-line-soft">{d.home.watch}</Link>
          )}
        </div>
      </section>

      <HomeExplorer d={d} recent={recent} newest={newest} trips={trips} cities={cityPins} />

      <section className="flex flex-col gap-4" aria-labelledby="cities-title">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 id="cities-title" className="font-serif text-3xl">{d.home.startCity}</h2>
          <Link href={href(lang, '/destinations')} className="font-semibold">{d.home.allDestinations} →</Link>
        </div>
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-5">
          {cities.map((c) => <CityTile key={c.id} c={c} lang={lang} d={d} />)}
        </div>
      </section>
    </main>
  );
}
