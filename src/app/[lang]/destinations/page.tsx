import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CityTile } from '@/components/CityTile';
import { getCities, loadData } from '@/lib/data';
import Link from 'next/link';
import { fmt, getDict, href, isLocale } from '@/lib/i18n';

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
  return (
    <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 flex flex-col gap-6">
      <h1 className="font-serif text-[44px]">{d.lists.destinationsTitle}</h1>
      <p className="text-muted -mt-4">{fmt(d.lists.destinationsSub, { n: getCities().length })}</p>
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        {getCities().map((c) => <CityTile key={c.id} c={c} lang={lang} d={d} wide />)}
      </div>
      <p className="text-[13px] text-muted">{d.photos.tilesNote} <Link href={href(lang, '/credits')}>{d.photos.seeCredits}</Link></p>
    </main>
  );
}
