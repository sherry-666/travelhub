import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { VideoGrid } from '@/components/VideoGrid';
import { videoCard } from '@/lib/cards';
import { getVideos, loadData } from '@/lib/data';
import { getDict, isLocale } from '@/lib/i18n';
import { pageMeta } from '@/lib/seo';

// Data comes from MongoDB through an in-memory cache (see src/lib/data.ts).
export const revalidate = 3600;

export async function generateMetadata({ params }: PageProps<'/[lang]/videos'>): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const d = getDict(lang);
  return pageMeta(lang, '/videos', { title: d.home.allVideosTitle, description: d.home.allVideosSub });
}

/** Every video, newest first: where "View all videos" on the home page goes. */
export default async function VideosPage({ params }: PageProps<'/[lang]/videos'>) {
  const { lang } = await params;
  await loadData();
  if (!isLocale(lang)) notFound();
  const d = getDict(lang);
  const cards = getVideos()
    .slice()
    .sort((a, b) => Date.parse(b.publishedAt!) - Date.parse(a.publishedAt!))
    .map((v) => ({ ...videoCard(v, lang), cityIds: v.cityIds }));

  return (
    <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 sm:py-9 flex flex-col gap-6">
      <div>
        <h1 className="font-serif text-[42px] leading-tight">{d.home.allVideosTitle}</h1>
        <p className="text-muted text-[15px] sm:text-base mt-1">{d.home.allVideosSub}</p>
      </div>
      <VideoGrid cards={cards} d={d} rows={4} />
    </main>
  );
}
