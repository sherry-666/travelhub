import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CreatorDirectory } from '@/components/CreatorDirectory';
import { creatorProfile } from '@/lib/creatorProfiles';
import { getCreators, getCities, loadData } from '@/lib/data';
import { getDict, isLocale, tr } from '@/lib/i18n';
import { clip, pageMeta } from '@/lib/seo';

// Data comes from MongoDB through an in-memory cache (see src/lib/data.ts).
export const revalidate = 3600;

export async function generateMetadata({ params }: PageProps<'/[lang]/creators'>): Promise<Metadata> {
  const { lang } = await params;
  await loadData();
  if (!isLocale(lang)) return {};
  const d = getDict(lang);
  return pageMeta(lang, '/creators', { title: d.lists.creatorsTitle, description: clip(`${d.lists.creatorsSub} ${getCreators().map((c) => c.name).join(', ')}`) });
}

export default async function CreatorsPage({ params, searchParams }: PageProps<'/[lang]/creators'>) {
  const { lang } = await params;
  await loadData();
  if (!isLocale(lang)) notFound();
  const d = getDict(lang);
  const q = await searchParams;
  const profiles = getCreators().map(creatorProfile);
  const ids = new Set(profiles.flatMap(p => p.cityIds));
  const cities = getCities().filter(c => ids.has(c.id)).map(c => ({ id: c.id, name: tr(c.name, lang) }))
    .sort((a, b) => a.name.localeCompare(b.name, lang));
  const city = typeof q.city === 'string' && ids.has(q.city) ? q.city : '';
  const style = typeof q.style === 'string' && profiles.some(p => p.styles.some(s => s === q.style)) ? q.style : '';

  return (
    <main className="max-w-[1200px] mx-auto px-4 sm:px-6 pb-10">
      <div className="relative isolate py-6 sm:py-9">
        <div aria-hidden="true" className="absolute inset-y-0 -right-4 sm:right-0 -z-10 w-[min(65vw,360px)] bg-[url(/creators/ridges.svg)] bg-contain bg-no-repeat bg-right mask-l-from-55%" />
        <h1 className="font-serif text-[42px] leading-tight">{d.lists.creatorsTitle}</h1>
        <p className="text-muted text-[15px] sm:text-base mt-1">{d.lists.creatorsSub}</p>
      </div>
      <CreatorDirectory profiles={profiles} cities={cities} lang={lang} d={d} initialCity={city} initialStyle={style} />
    </main>
  );
}
