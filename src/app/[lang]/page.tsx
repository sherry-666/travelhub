import Link from 'next/link';
import { notFound } from 'next/navigation';
import { HomeExplorer, type RecentPin } from '@/components/HomeExplorer';
import { TopDestinations } from '@/components/TopDestinations';
import { HomeRecentVideos } from '@/components/home/HomeRecentVideos';
import { videoCard } from '@/lib/cards';
import { getCityImage } from '@/lib/cityImages';
import { getCity, getRoute, getVideos, loadData } from '@/lib/data';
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
  // Pin the last 2 months' videos where they end (their last stop). A day of slack covers the
  // hourly cache; the browser trims to exactly 60 days.
  const since = daysAgo(61);
  const recent: RecentPin[] = newestFirst.filter((v) => Date.parse(v.publishedAt!) >= since).flatMap((v) => {
    const last = getRoute(v.id).at(-1);
    if (!last) return [];
    const city = getCity(last.poi.cityId);
    return [{
      card: videoCard(v, lang), lng: last.poi.lng, lat: last.poi.lat, placeName: tr(last.poi.name, lang),
      city: city && {
        name: tr(city.name, lang), zh: city.zh, href: href(lang, `/city/${city.id}`), photo: getCityImage(city.id)?.src,
      },
    }];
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
