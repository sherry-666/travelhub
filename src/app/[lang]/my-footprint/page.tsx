import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MyFootprint } from '@/components/account/MyFootprint';
import { buildCatalog } from '@/lib/catalog';
import { loadData } from '@/lib/data';
import { getDict, isLocale } from '@/lib/i18n';
import { getAccountDict } from '@/lib/i18nAccount';
import { pageMeta } from '@/lib/seo';

// The page itself is public and cached; each person's footprint is read in their browser only.
export const revalidate = 3600;

export async function generateMetadata({ params }: PageProps<'/[lang]/my-footprint'>): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return pageMeta(lang, '/my-footprint', {
    title: getAccountDict(lang).myFootprint, description: getDict(lang).home.lede, robots: { index: false, follow: false },
  });
}

export default async function MyFootprintPage({ params }: PageProps<'/[lang]/my-footprint'>) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await loadData();
  return <main><MyFootprint catalog={buildCatalog(lang)} /></main>;
}
