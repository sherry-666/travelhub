import Link from 'next/link';
import { notFound } from 'next/navigation';
import { HomeExplorer, type RecentPin } from '@/components/HomeExplorer';
import { CityTile } from '@/components/CityTile';
import { videoCard } from '@/lib/cards';
import { getCities, getRoute, getVideos, loadData } from '@/lib/data';
import { getDict, href, isLocale, tr } from '@/lib/i18n';

// "Ago" labels and the 7-day highlight depend on the current time, so refresh hourly.
export const revalidate = 3600;

export default async function Home({ params }: PageProps<'/[lang]'>) {
  const { lang } = await params;
  await loadData();
  if (!isLocale(lang)) notFound();
  const d = getDict(lang);

  // Pin the newest videos where they end (their last stop).
  const recent: RecentPin[] = getVideos().slice(0, 8).flatMap((v) => {
    const last = getRoute(v.id).at(-1);
    return last ? [{ card: videoCard(v, lang), lng: last.poi.lng, lat: last.poi.lat, placeName: tr(last.poi.name, lang) }] : [];
  });
  const cities = getCities();
  const newest = getVideos().slice(0, 8).map((v) => videoCard(v, lang));

  return (
    <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-10 flex flex-col gap-10">
      <h1 className="font-serif text-[32px] sm:text-[44px] leading-[1.1] text-ink -mb-4">{d.home.title}</h1>

      <HomeExplorer d={d} lang={lang} recent={recent} newest={newest}  />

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
