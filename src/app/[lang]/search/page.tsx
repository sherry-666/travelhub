import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { SearchResults, type SearchItem } from '@/components/SearchResults';
import { getCities, getCity, getCreator, getCreators, getPois, getVideos, loadData } from '@/lib/data';
import { getDict, href, isLocale, tr } from '@/lib/i18n';
import { pageMeta } from '@/lib/seo';
import { LOCALES } from '@/lib/types';

// Data comes from MongoDB through an in-memory cache (see src/lib/data.ts).
export const revalidate = 3600;

export async function generateMetadata({ params }: PageProps<'/[lang]/search'>): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const d = getDict(lang);
  return pageMeta(lang, '/search', { title: d.lists.searchTitle, description: d.lists.searchHint });
}

const norm = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const all = (t: { en: string; es?: string; fr?: string }) => LOCALES.map((l) => t[l] ?? '').join(' ');

export default async function SearchPage({ params }: PageProps<'/[lang]/search'>) {
  const { lang } = await params;
  await loadData();
  if (!isLocale(lang)) notFound();
  const d = getDict(lang);
  // Match every language and the Chinese name, so "熊猫", "panda" and "pandas" all work.
  const items: SearchItem[] = [
    ...getCities().map((c) => ({ kind: 'city' as const, title: tr(c.name, lang), sub: tr(c.tagline, lang), href: href(lang, `/city/${c.id}`), text: norm(`${all(c.name)} ${c.zh}`) })),
    ...getPois().map((p) => ({ kind: 'sight' as const, title: tr(p.name, lang), sub: tr(getCity(p.cityId)?.name, lang), href: href(lang, `/sight/${p.id}`), text: norm(`${all(p.name)} ${p.zh} ${p.aliases.join(' ')} ${all(getCity(p.cityId)!.name)}`) })),
    ...getCreators().map((c) => ({ kind: 'creator' as const, title: c.name, sub: c.bio, href: href(lang, `/creator/${c.id}`), text: norm(`${c.name} ${c.bio}`) })),
    ...getVideos().map((v) => ({ kind: 'video' as const, title: v.title, sub: getCreator(v.creatorId)!.name, href: href(lang, `/video/${v.id}`), text: norm(`${v.title} ${getCreator(v.creatorId)!.name} ${v.cityIds.map((id) => all(getCity(id)!.name)).join(' ')}`) })),
  ];
  const kindLabels = { city: d.lists.kindCity, sight: d.city.sightGuide, creator: d.nav.creators, video: d.nav.routes };
  return (
    <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 flex flex-col gap-6">
      <h1 className="font-serif text-[44px]">{d.lists.searchTitle}</h1>
      <Suspense><SearchResults items={items} d={d} kindLabels={kindLabels} /></Suspense>
    </main>
  );
}
