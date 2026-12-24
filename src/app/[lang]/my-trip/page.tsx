import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MyTrip } from '@/components/account/MyTrip';
import { buildCatalog } from '@/lib/catalog';
import { loadData } from '@/lib/data';
import { getDict, isLocale } from '@/lib/i18n';
import { getAccountDict } from '@/lib/i18nAccount';
import { pageMeta } from '@/lib/seo';

// The page itself is public and cached; each person's saved list is read in their browser only.
export const revalidate = 3600;

export async function generateMetadata({ params }: PageProps<'/[lang]/my-trip'>): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return pageMeta(lang, '/my-trip', {
    title: getAccountDict(lang).myTrip, description: getDict(lang).home.lede, robots: { index: false, follow: false },
  });
}

export default async function MyTripPage({ params }: PageProps<'/[lang]/my-trip'>) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await loadData();
  return <main><MyTrip catalog={buildCatalog(lang)} /></main>;
}
