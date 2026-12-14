import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CityTile } from '@/components/CityTile';
import { TopDestinations } from '@/components/TopDestinations';
import { ProvinceMap, type ProvinceCities } from '@/components/ProvinceMap';
import { TripFinder } from '@/components/TripFinder';
import type { CityLinks } from '@/components/FavoritesQuiz';
import { getCities, getVideosByCity, loadData } from '@/lib/data';
import { getTripClips, getTripMusic, getTripVideos } from '@/lib/tripPhotos';
import Link from 'next/link';
import { fmt, getDict, href, isLocale, tr } from '@/lib/i18n';

// Data comes from MongoDB through a cache that refreshes hourly (see src/lib/data.ts).
export const revalidate = 3600;

export async function generateMetadata({ params }: PageProps<'/[lang]/destinations'>): Promise<Metadata> {
  const { lang } = await params;
  await loadData();
  return { title: getDict(isLocale(lang) ? lang : 'en').lists.destinationsTitle };
}

export default async function DestinationsPage({ params }: PageProps<'/[lang]/destinations'>) {
  const { lang } = await params;
  await loadData();
  if (!isLocale(lang)) notFound();
  const d = getDict(lang);
  // Cities on the site by province, the most filmed first.
  const byProvince: ProvinceCities = {};
  getCities()
    .map((c) => ({ c, n: getVideosByCity(c.id).length }))
    .sort((a, b) => b.n - a.n)
    .forEach(({ c }) => (byProvince[c.provinceId] ??= []).push({ href: href(lang, `/city/${c.id}`), name: tr(c.name, lang) }));
  const cityLinks: CityLinks = Object.fromEntries(getCities().map((c) => [c.id, { href: href(lang, `/city/${c.id}`), name: tr(c.name, lang) }]));
  return (
    <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 flex flex-col gap-6">
      <h1 className="font-serif text-[44px]">{d.lists.destinationsTitle}</h1>
      <section id="provinces" className="flex flex-col gap-4 scroll-mt-20" aria-labelledby="prov-title">
        <h2 id="prov-title" className="font-serif text-3xl">{d.explore.tabProvinces}</h2>
        <ProvinceMap d={d} lang={lang} cities={byProvince} />
      </section>
      <div id="top" className="flex flex-col gap-10 pt-6 scroll-mt-20">
        <TopDestinations lang={lang} d={d} allHref="#all-destinations" />
        <section id="all-destinations" className="flex flex-col gap-4" aria-labelledby="all-dest-title">
          <div className="flex flex-col gap-1">
            <h2 id="all-dest-title" className="font-serif text-3xl">{d.lists.allTitle}</h2>
            <p className="text-[15px] text-muted">{fmt(d.lists.destinationsSub, { n: getCities().length })}</p>
          </div>
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {getCities().map((c) => <CityTile key={c.id} c={c} lang={lang} d={d} wide />)}
          </div>
        </section>
        <p className="text-[13px] text-muted pb-16">{d.photos.tilesNote} <Link href={href(lang, '/credits')}>{d.photos.seeCredits}</Link></p>
      </div>
      <TripFinder d={d} lang={lang} cities={cityLinks} clips={getTripClips()} music={getTripMusic()} videos={getTripVideos()} />
    </main>
  );
}
