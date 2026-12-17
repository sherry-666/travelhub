'use client';
import Link from 'next/link';
import type { Dict } from '@/lib/i18n';
import { Pager, usePaged } from './Pager';

export type CityVisitPlace = { id: string; name: string; zh: string; href: string; tripIds: string[] };
export type CityVisitCard = {
  id: string; name: string; zh: string; seal: string; tint: string; href: string; intro: string; img?: { src: string; alt: string };
  /** The creator's places in this city, most visited (across all videos on the site) first. */
  places: CityVisitPlace[];
};

const TOP = 5;

/** Creator page: one card per city they visited, with the city's top places from their videos. */
export function CityVisitCards({ cards, videoCount, trip, d, rows, resetKey }: {
  cards: CityVisitCard[]; videoCount: (cityId: string) => number; trip: string | null; d: Dict;
  /** Show this many rows at a time, with page buttons; back to page 1 when resetKey changes. */
  rows?: number; resetKey: string;
}) {
  const paged = usePaged(cards, rows, resetKey);
  return (
    <div className="flex flex-col gap-4">
    <ul className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
      {paged.shown.map((c) => {
        const places = trip ? c.places.filter((p) => p.tripIds.includes(trip)) : c.places;
        const more = places.length - TOP;
        const n = videoCount(c.id);
        return (
          <li key={c.id} className="flex flex-col bg-white border border-line rounded-[22px] overflow-hidden hover:border-mist">
            <Link href={c.href} className="group relative h-32 block overflow-hidden no-underline" style={{ background: c.tint }}>
              {c.img ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.img.src} alt={c.img.alt} loading="lazy" decoding="async" className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
                  <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[rgba(16,34,63,.7)] via-[rgba(16,34,63,.1)] to-transparent" />
                </>
              ) : (
                <span lang="zh" aria-hidden="true" className="absolute right-4 top-3 font-hanzi text-white/80 text-[44px] leading-none">{c.zh}</span>
              )}
              <span className="absolute left-4 bottom-3 right-4 flex items-end justify-between gap-2 text-white">
                <span className="font-serif text-2xl leading-tight drop-shadow-sm">{c.name}</span>
                {n > 0 && <span className="text-[13px] font-semibold opacity-90 shrink-0">{d.common.videos.replace('{n}', String(n))}</span>}
              </span>
            </Link>
            <div className="p-4 flex flex-col gap-2">
              {c.intro && <p className="text-[14px] text-muted leading-snug line-clamp-3 mb-1">{c.intro}</p>}
              <span className="text-[12px] font-semibold uppercase tracking-wide text-muted-2">{d.creator.topPlaces}</span>
              <ol className="flex flex-col gap-1.5">
                {places.slice(0, TOP).map((p) => (
                  <li key={p.id} className="flex items-baseline justify-between gap-2">
                    <Link href={p.href} className="text-[15px] font-semibold text-ink no-underline hover:underline truncate">{p.name}</Link>
                    <span lang="zh" className="font-hanzi text-[13px] text-muted shrink-0">{p.zh}</span>
                  </li>
                ))}
              </ol>
              {more > 0 && <span className="text-[13px] text-muted-2">{d.creator.morePlaces.replace('{n}', String(more))}</span>}
            </div>
          </li>
        );
      })}
    </ul>
    <Pager page={paged.page} pages={paged.pages} setPage={paged.setPage} d={d} />
    </div>
  );
}
