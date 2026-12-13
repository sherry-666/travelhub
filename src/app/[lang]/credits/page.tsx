import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PhotoCredit } from '@/components/PhotoCredit';
import { allCityImages, commonsPage } from '@/lib/cityImages';
import { getCities, loadData } from '@/lib/data';
import { getDict, href, isLocale, tr } from '@/lib/i18n';

// Data comes from MongoDB through a cache that refreshes hourly (see src/lib/data.ts).
export const revalidate = 3600;

export async function generateMetadata({ params }: PageProps<'/[lang]/credits'>): Promise<Metadata> {
  const { lang } = await params;
  await loadData();
  return { title: getDict(isLocale(lang) ? lang : 'en').photos.creditsTitle };
}

export default async function CreditsPage({ params }: PageProps<'/[lang]/credits'>) {
  const { lang } = await params;
  await loadData();
  if (!isLocale(lang)) notFound();
  const d = getDict(lang);
  const imgs = new Map(allCityImages());
  return (
    <main className="max-w-[900px] mx-auto px-4 sm:px-6 py-8 flex flex-col gap-6">
      <h1 className="font-serif text-[44px]">{d.photos.creditsTitle}</h1>
      <p className="text-muted -mt-2 max-w-[68ch]">{d.photos.creditsIntro}</p>
      <ul className="flex flex-col divide-y divide-line bg-white border border-line rounded-[22px]">
        {getCities().map((c) => {
          const img = imgs.get(c.id);
          return (
            <li key={c.id} className="p-4 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4">
              <Link href={href(lang, `/city/${c.id}`)} className="font-semibold sm:w-44 shrink-0">{tr(c.name, lang)}</Link>
              <span className="text-[14px] text-muted">
                {img ? <PhotoCredit img={{ ...img, page: commonsPage(img) }} d={d} /> : d.photos.noPhoto}
              </span>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
