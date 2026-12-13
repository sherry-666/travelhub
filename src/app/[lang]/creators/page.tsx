import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Avatar, SampleTag } from '@/components/VideoCard';
import { getCreators, getFootprint, getVideosByCreator, loadData } from '@/lib/data';
import { fmt, getDict, href, isLocale } from '@/lib/i18n';

// Data comes from MongoDB through a cache that refreshes hourly (see src/lib/data.ts).
export const revalidate = 3600;

export async function generateMetadata({ params }: PageProps<'/[lang]/creators'>): Promise<Metadata> {
  const { lang } = await params;
  await loadData();
  return { title: getDict(isLocale(lang) ? lang : 'en').lists.creatorsTitle };
}

export default async function CreatorsPage({ params }: PageProps<'/[lang]/creators'>) {
  const { lang } = await params;
  await loadData();
  if (!isLocale(lang)) notFound();
  const d = getDict(lang);
  return (
    <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3"><h1 className="font-serif text-[44px]">{d.lists.creatorsTitle}</h1></div>
      <p className="text-muted -mt-4">{d.lists.creatorsSub}</p>
      <ul className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        {getCreators().map((c) => {
          const fp = getFootprint(c.id);
          return (
            <li key={c.id}>
              <Link href={href(lang, `/creator/${c.id}`)} className="flex gap-4 h-full bg-white border border-line rounded-[22px] p-5 no-underline text-ink hover:border-mist">
                <Avatar initials={c.initials} tint={c.tint} src={c.avatar} size={56} />
                <span className="flex flex-col gap-1 min-w-0">
                  <span className="flex flex-wrap items-center gap-2"><span className="font-serif text-xl">{c.name}</span>{c.sample && <SampleTag d={d} />}</span>
                  <span className="text-[14px] text-muted line-clamp-2">{c.bio}</span>
                  <span className="text-[13px] text-muted-2">{d.langName[c.language]} · {fmt(d.common.videos, { n: getVideosByCreator(c.id).length })} · {fmt(d.common.sights, { n: fp.length })}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
