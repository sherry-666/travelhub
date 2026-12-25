import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Search } from '@/components/SearchResults';
import { getDict, isLocale } from '@/lib/i18n';
import { pageMeta } from '@/lib/seo';

export async function generateMetadata({ params }: PageProps<'/[lang]/search'>): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const d = getDict(lang);
  return pageMeta(lang, '/search', { title: d.lists.searchTitle, description: d.lists.searchHint });
}

export default async function SearchPage({ params }: PageProps<'/[lang]/search'>) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const d = getDict(lang);
  return (
    <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 flex flex-col gap-6">
      <h1 className="font-serif text-[44px]">{d.lists.searchTitle}</h1>
      <Search lang={lang} t={{
        label: d.nav.searchLabel, placeholder: d.nav.search, hint: d.lists.searchHint, none: d.lists.searchNone, close: d.lists.searchClose,
        count: d.lists.searchCount, loading: d.lists.searchLoading, failed: d.lists.searchFailed, tryAgain: d.common.tryAgain, viewAll: d.common.viewAll,
        kinds: { city: d.lists.kindCity, sight: d.city.sightGuide, creator: d.nav.creators, video: d.nav.routes },
      }} />
    </main>
  );
}
