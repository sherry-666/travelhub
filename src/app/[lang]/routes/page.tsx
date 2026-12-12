import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { VideoGrid } from '@/components/VideoGrid';
import { SampleTag } from '@/components/VideoCard';
import { videoCard } from '@/lib/cards';
import { getCities, getVideos } from '@/lib/data';
import { getDict, isLocale, tr } from '@/lib/i18n';

export async function generateMetadata({ params }: PageProps<'/[lang]/routes'>): Promise<Metadata> {
  const { lang } = await params;
  return { title: getDict(isLocale(lang) ? lang : 'en').lists.routesTitle };
}

export default async function RoutesPage({ params }: PageProps<'/[lang]/routes'>) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const d = getDict(lang);
  const cards = getVideos().map((v) => ({ ...videoCard(v, lang), cityIds: v.cityIds }));
  return (
    <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3"><h1 className="font-serif text-[44px]">{d.lists.routesTitle}</h1><SampleTag d={d} /></div>
      <p className="text-muted -mt-4">{d.lists.routesSub}</p>
      <VideoGrid cards={cards} d={d} cities={getCities().map((c) => ({ id: c.id, name: tr(c.name, lang) }))} cols="lg:grid-cols-4" />
    </main>
  );
}
