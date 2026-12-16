import Link from 'next/link';
import { notFound } from 'next/navigation';
import { HomeExplorer, type RecentPin } from '@/components/HomeExplorer';
import { FeaturedCities } from '@/components/FeaturedCities';
import { TopDestinations } from '@/components/TopDestinations';
import { VideoCard } from '@/components/VideoCard';
import { Ago } from '@/components/Ago';
import { videoCard } from '@/lib/cards';
import { getCityImage } from '@/lib/cityImages';
import { getCity, getRoute, getVideos, getVideosByCity, loadData } from '@/lib/data';
import { agoLabels, getDict, href, isLocale, tr } from '@/lib/i18n';

// "Ago" labels and the 2-month map window depend on the current time, so refresh hourly.
export const revalidate = 3600;

const daysAgo = (n: number) => Date.now() - n * 86400_000;

// Editorial picks in carousel order. Only link to published routes with approved stops.
const featured = [
  { id: 'beijing', route: 'itchy-boots-wild-great-wall' },
  { id: 'shanghai', route: 'josie-shanghai-first-day' },
  { id: 'shenzhen', route: 'ken-shenzhen-advanced-city' },
  { id: 'chongqing', route: 'ken-chongqing-confusing-city' },
  { id: 'dali', route: 'jetlag-yunnan-favorite-province' },
];

export default async function Home({ params }: PageProps<'/[lang]'>) {
  const { lang } = await params;
  await loadData();
  if (!isLocale(lang)) notFound();
  const d = getDict(lang);

  const newestFirst = [...getVideos()].sort((a, b) => Date.parse(b.publishedAt!) - Date.parse(a.publishedAt!));
  const cities = featured.flatMap(({ id, route }) => {
    const city = getCity(id);
    if (!city) return [];
    const videos = getVideosByCity(id);
    const hasStops = (v: typeof videos[number]) => getRoute(v.id).some((stop) => stop.poi.cityId === id);
    const video = videos.find((v) => v.id === route && hasStops(v)) ?? videos.find(hasStops);
    return [{
      id, name: tr(city.name, lang), zh: city.zh, description: tr(city.tagline, lang),
      lng: city.lng, lat: city.lat, photo: getCityImage(id)?.src,
      guide: href(lang, `/city/${id}`), route: video && href(lang, `/video/${video.id}`),
    }];
  });

  // Pin the last 2 months' videos where they end (their last stop). A day of slack covers the
  // hourly cache; the browser trims to exactly 60 days.
  const since = daysAgo(61);
  const recent: RecentPin[] = newestFirst.filter((v) => Date.parse(v.publishedAt!) >= since).flatMap((v) => {
    const last = getRoute(v.id).at(-1);
    return last ? [{ card: videoCard(v, lang), lng: last.poi.lng, lat: last.poi.lat, placeName: tr(last.poi.name, lang) }] : [];
  });

  return (
    <main className="max-w-[1200px] mx-auto px-3 sm:px-6 py-4 sm:py-7 flex flex-col gap-7 sm:gap-10">
      <FeaturedCities cities={cities} lang={lang} t={d.home} />

      <section className="flex flex-col gap-4" aria-labelledby="recent-videos-title">
        <HomeExplorer d={d} lang={lang} recent={recent} />
        <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-3">
          {newestFirst.slice(0, 6).map((v) => (
            <VideoCard key={v.id} v={videoCard(v, lang)} d={d} badge={
              <span className="absolute right-2.5 top-2.5 bg-white text-ink text-xs font-semibold px-2 py-1 rounded-md has-[time:empty]:hidden">
                <Ago iso={v.publishedAt!} t={agoLabels(d)} />
              </span>
            } />
          ))}
        </div>
      </section>

      <TopDestinations lang={lang} d={d} />

      <div className="-mt-4 flex justify-center">
        <Link href={href(lang, '/destinations')} className="h-12 px-7 rounded-full bg-cobalt text-white font-semibold text-[15px] inline-flex items-center gap-2 no-underline hover:bg-cobalt-dark hover:text-white">
          {d.home.exploreChina} <span aria-hidden="true">→</span>
        </Link>
      </div>
    </main>
  );
}
