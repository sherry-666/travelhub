import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AllCities, type CityCard, type CityGroup } from '@/components/AllCities';
import { destData, getTopDestinations, TopDestinations } from '@/components/TopDestinations';
import { AllChina, ProvinceGuide, type ProvinceInfo } from '@/components/ProvinceGuide';
import { TripFinder } from '@/components/TripFinder';
import type { CityLinks } from '@/components/FavoritesQuiz';
import { ExploreMap } from '@/components/ExploreMap';
import { getCityImage } from '@/lib/cityImages';
import { getCities, getCity, getPoisByCity, getRoute, getVideosByCity, loadData } from '@/lib/data';
import { cityNames, provinceNames } from '@/lib/searchData';
import { getTripClips, getTripMusic, getTripVideos } from '@/lib/tripPhotos';
import Link from 'next/link';
import { fmt, getDict, href, isLocale, placesLabel, tr, type Dict } from '@/lib/i18n';
import { pageMeta } from '@/lib/seo';
import PROVINCES from '@/lib/provinceNames.json';
import type { City, Locale } from '@/lib/types';

// Data comes from MongoDB through an in-memory cache (see src/lib/data.ts).
export const revalidate = 3600;

export async function generateMetadata({ params }: PageProps<'/[lang]/destinations'>): Promise<Metadata> {
  const { lang } = await params;
  await loadData();
  if (!isLocale(lang)) return {};
  const d = getDict(lang);
  return pageMeta(lang, '/destinations', { title: d.lists.destinationsTitle, description: `${d.home.lede} ${fmt(d.lists.destinationsSub, { n: getCities().length })}` });
}

// Editorial picks in carousel order. Only link to published routes with approved stops.
const featured = [
  { id: 'beijing', route: 'itchy-boots-wild-great-wall' },
  { id: 'shanghai', route: 'josie-shanghai-first-day' },
  { id: 'shenzhen', route: 'ken-shenzhen-advanced-city' },
  { id: 'chongqing', route: 'ken-chongqing-confusing-city' },
  { id: 'dali', route: 'jetlag-yunnan-favorite-province' },
  { id: 'harbin', route: 'itchy-boots-harbin' },
  { id: 'lhasa', route: 'josie-lhasa-tibet' },
];

/** Provinces that are cities: each has one or two cities here, so they share a group. */
const CITY_PROVINCES = ['beijing', 'shanghai', 'chongqing', 'tianjin', 'hong-kong', 'macau'];

type ProvinceText = { zh: string; en: string; es?: string; fr?: string; name: string; intro: Record<Locale, string>; place: { en: string; es?: string; fr?: string } };
const NAMES = PROVINCES as Record<string, ProvinceText>;

const cityCount = (d: Dict, n: number) => (n === 1 ? d.creator.city : fmt(d.creator.cityCount, { n }));
const videoCount = (d: Dict, n: number) => (n === 1 ? d.creator.video : fmt(d.common.videos, { n }));

function cityCard(c: City, lang: Locale, d: Dict): CityCard {
  const photo = getCityImage(c.id);
  return {
    id: c.id, href: href(lang, `/city/${c.id}`), name: tr(c.name, lang), zh: c.zh, tint: c.tint, tagline: tr(c.tagline, lang), img: photo?.small, position: photo?.position,
    count: `${placesLabel(d, getPoisByCity(c.id).length)} · ${videoCount(d, getVideosByCity(c.id).length)}`,
    names: cityNames(lang, c),
  };
}

/** All cities by province, A to Z, with Beijing, Shanghai and the like first. */
function cityGroups(cities: City[], lang: Locale, d: Dict): CityGroup[] {
  const card = (c: City) => cityCard(c, lang, d);
  const big = cities.filter((c) => CITY_PROVINCES.includes(c.provinceId));
  const provinces = [...new Set(cities.map((c) => c.provinceId))].filter((id) => !CITY_PROVINCES.includes(id));
  return [
    { id: 'city-provinces', title: d.lists.cityProvinces, icon: 'beijing', count: cityCount(d, big.length),
      // Searching "Chongqing" also finds Wushan, which is in it.
      cities: big.map((c) => ({ ...card(c), names: [...new Set([...cityNames(lang, c), ...provinceNames(lang, c.provinceId)])] })), names: [] },
    ...provinces.map((id): CityGroup => {
      const own = cities.filter((c) => c.provinceId === id);
      return { id, title: NAMES[id] ? tr(NAMES[id], lang) : id, zh: NAMES[id]?.zh, icon: id, count: cityCount(d, own.length), cities: own.map(card), names: provinceNames(lang, id) };
    }).sort((a, b) => a.title.localeCompare(b.title, lang)),
  ].filter((g) => g.cities.length);
}

/** Up to this many cities, a province has one list of full cards instead of a top three that repeats it. */
const FEW = 3;

/** Every province with its introduction and its own top and full lists, A to Z. */
function provinceGuides(cities: City[], lang: Locale, d: Dict): (ProvinceInfo & { count: string })[] {
  const ranked = getTopDestinations(Infinity);
  return Object.entries(NAMES).map(([id, p]) => {
    const own = cities.filter((c) => c.provinceId === id);
    const few = own.length <= FEW;
    const top = ranked.filter((x) => x.city.provinceId === id).slice(0, FEW);
    const places = own.reduce((n, c) => n + getPoisByCity(c.id).length, 0);
    const videos = new Set(own.flatMap((c) => getVideosByCity(c.id).map((v) => v.id))).size;
    // A city without a video isn't ranked: then the short list uses the small tiles, so no city is missing.
    const cardsFit = few && top.length === own.length;
    return {
      id, name: tr(p, lang), zh: p.zh, meaning: p.name.replaceAll('\n', ' '), intro: p.intro[lang], place: tr(p.place, lang),
      credit: `${href(lang, '/credits')}#photo-${id}`, count: own.length ? cityCount(d, own.length) : '',
      stats: own.length ? [cityCount(d, own.length), placesLabel(d, places), videoCount(d, videos)] : [],
      top: few ? [] : top.map((x) => destData(x, lang, d)),
      few: cardsFit ? top.map((x) => destData(x, lang, d)) : [],
      all: cardsFit ? [] : own.map((c) => cityCard(c, lang, d)),
    };
  }).sort((a, b) => a.name.localeCompare(b.name, lang));
}

export default async function DestinationsPage({ params }: PageProps<'/[lang]/destinations'>) {
  const { lang } = await params;
  await loadData();
  if (!isLocale(lang)) notFound();
  const d = getDict(lang);
  const cities = featured.flatMap(({ id, route }) => {
    const city = getCity(id);
    if (!city) return [];
    const videos = getVideosByCity(id);
    const hasStops = (v: typeof videos[number]) => getRoute(v.id).some((stop) => stop.poi.cityId === id);
    const video = videos.find((v) => v.id === route && hasStops(v)) ?? videos.find(hasStops);
    return [{
      id, name: tr(city.name, lang), zh: city.zh, description: tr(city.tagline, lang),
      lng: city.lng, lat: city.lat, photo: getCityImage(id)?.small,
      guide: href(lang, `/city/${id}`), route: video && href(lang, `/video/${video.id}`),
    }];
  });

  // Cities on the site, the most filmed first.
  const mostFilmed = getCities()
    .map((c) => ({ c, n: getVideosByCity(c.id).length }))
    .sort((a, b) => b.n - a.n)
    .map(({ c }) => c);
  const guides = provinceGuides(mostFilmed, lang, d);
  const cityLinks: CityLinks = Object.fromEntries(getCities().map((c) => [c.id, { href: href(lang, `/city/${c.id}`), name: tr(c.name, lang) }]));
  return (
    <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 flex flex-col gap-6">
      <ExploreMap cities={cities} provinces={guides.map(({ id, name, zh, count }) => ({ id, name, zh, count }))} lang={lang} d={d} />
      <ProvinceGuide provinces={guides} t={{
        allChina: d.explore.allChina, topIn: d.explore.topIn, topSub: d.home.topDestSub, allIn: d.explore.allIn,
        topSights: d.home.topSights, none: d.lists.provNone, credits: d.photos.seeCredits,
      }} />
      <TripFinder d={d} lang={lang} cities={cityLinks} clips={getTripClips()} music={getTripMusic()} videos={getTripVideos()} />
      <div id="top" className="flex flex-col gap-10 pt-6 scroll-mt-20">
        <AllChina>
        <TopDestinations lang={lang} d={d} allHref="#all-destinations" />
        <section id="all-destinations" className="flex flex-col gap-4" aria-labelledby="all-dest-title">
          <div className="flex flex-col gap-1">
            <h2 id="all-dest-title" className="font-serif text-3xl">{d.lists.allTitle}</h2>
            <p className="text-[15px] text-muted">{fmt(d.lists.destinationsSub, { n: getCities().length })}</p>
          </div>
          <AllCities groups={cityGroups(mostFilmed, lang, d)} t={{ search: d.lists.searchCities, none: d.creator.noCities, found: d.lists.searchCount, close: d.lists.searchClose }} />
        </section>
        </AllChina>
        <p className="text-[13px] text-muted pb-16">{d.photos.tilesNote} <Link href={href(lang, '/credits')}>{d.photos.seeCredits}</Link></p>
      </div>
    </main>
  );
}
