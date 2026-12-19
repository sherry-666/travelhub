import Link from 'next/link';
import { notFound } from 'next/navigation';
import { HomeExplorer, type RecentPin } from '@/components/HomeExplorer';
import { TopDestinations } from '@/components/TopDestinations';
import { HomeRecentVideos } from '@/components/home/HomeRecentVideos';
import { videoCard, videoPlaces } from '@/lib/cards';
import { getCityImage } from '@/lib/cityImages';
import { getCity, getVideos, loadData } from '@/lib/data';
import { getDict, href, isLocale, tr } from '@/lib/i18n';

// "Ago" labels and the 2-month map window depend on the current time, so refresh hourly.
export const revalidate = 3600;

const daysAgo = (n: number) => Date.now() - n * 86400_000;

export default async function Home({ params }: PageProps<'/[lang]'>) {
  const { lang } = await params;
  await loadData();
  if (!isLocale(lang)) notFound();
  const d = getDict(lang);

  const newestFirst = [...getVideos()].sort((a, b) => Date.parse(b.publishedAt!) - Date.parse(a.publishedAt!));
  // Pin the last 2 months' videos on the city where most of their places are (the city centre,
  // not a place in the video: an edited video's last place is not where the creator is now).
  // A day of slack covers the hourly cache; the browser trims to exactly 60 days.
  const since = daysAgo(61);
  const recent: RecentPin[] = newestFirst.filter((v) => Date.parse(v.publishedAt!) >= since).flatMap((v) => {
    const places = videoPlaces(v.id);
    const perCity = new Map<string, number>();
    for (const p of places) perCity.set(p.cityId, (perCity.get(p.cityId) ?? 0) + 1);
    const cityIds = [...new Set([...v.cityIds, ...perCity.keys()])].filter((id) => getCity(id));
    // Most places first; the video's own city order breaks ties.
    cityIds.sort((a, b) => (perCity.get(b) ?? 0) - (perCity.get(a) ?? 0));
    const cities = cityIds.map((id) => getCity(id)!).map((c) => ({
      name: tr(c.name, lang), zh: c.zh, href: href(lang, `/city/${c.id}`), photo: getCityImage(c.id)?.src,
    }));
    const main = cityIds[0] ? getCity(cityIds[0]) : undefined;
    if (!main || !places.length) return [];
    return [{ card: videoCard(v, lang), lng: main.lng, lat: main.lat, cities }];
  });

  return (
    <main className="max-w-[1200px] mx-auto px-3 sm:px-6 py-4 sm:py-7 flex flex-col gap-7 sm:gap-10">
      <HomeExplorer d={d} lang={lang} recent={recent} />

      <HomeRecentVideos videos={newestFirst.slice(0, 6)} lang={lang} d={d} />

      <TopDestinations lang={lang} d={d} />

      <div className="-mt-4 flex justify-center">
        <Link href={href(lang, '/destinations')} className="h-12 px-7 rounded-full bg-cobalt text-white font-semibold text-[15px] inline-flex items-center gap-2 no-underline hover:bg-cobalt-dark hover:text-white">
          {d.home.exploreChina} <span aria-hidden="true">→</span>
        </Link>
      </div>
    </main>
  );
}
