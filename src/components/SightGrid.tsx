'use client';
import { useState } from 'react';
import Link from 'next/link';
import type { Dict } from '@/lib/i18n';
import { TAGS, type Tag } from '@/lib/types';
import { TagIcon, TagIcons } from './TagIcons';
import { Heart } from './account/Heart';
import { placeItem } from './account/items';

export type SightCardData = { id: string; name: string; zh: string; summary: string; meta: string; href: string; tags: Tag[]; tripUrl?: string };

/** City page list of places, with All / Food / Nature / Culture filter chips. */
export function SightGrid({ sights, d, cityId }: { sights: SightCardData[]; d: Dict; cityId?: string }) {
  const [tag, setTag] = useState<Tag | null>(null);
  const present = TAGS.filter((t) => sights.some((s) => s.tags.includes(t)));
  const shown = tag ? sights.filter((s) => s.tags.includes(tag)) : sights;
  const chip = (active: boolean) =>
    `h-10 px-3.5 rounded-full border text-sm font-semibold inline-flex items-center gap-2 ${active ? 'bg-cobalt border-cobalt text-white' : 'bg-white border-line text-ink hover:border-mist'}`;
  return (
    <div className="flex flex-col gap-4">
      {present.length > 1 && (
        <div role="group" aria-label={d.tags.filter} className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={tag === null} onClick={() => setTag(null)} className={chip(tag === null)}>{d.tags.all}</button>
          {present.map((t) => (
            <button key={t} type="button" aria-pressed={tag === t} onClick={() => setTag(t)} className={chip(tag === t)}>
              <TagIcon tag={t} plain />{d.tags[t]}
            </button>
          ))}
        </div>
      )}
      <ul className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((p) => (
          <li key={p.id} className="relative flex flex-col gap-1.5 h-full bg-white border border-line rounded-[22px] p-4 hover:border-mist">
            <span className="flex items-start justify-between gap-2">
              <Link href={p.href} className="font-semibold text-[17px] no-underline text-ink hover:underline">{p.name}</Link>
              <span lang="zh" className="font-hanzi text-sm text-muted shrink-0">{p.zh}</span>
            </span>
            {cityId ? (
              <span className="flex items-center justify-between gap-2">
                <TagIcons tags={p.tags} labels={d.tags} size={26} />
                {/* Negative margins keep the row as tall as the icons, so the card does not grow. */}
                <Heart item={placeItem(p.id, cityId)} label={p.name} small className="-my-[5px] -mr-2" />
              </span>
            ) : <TagIcons tags={p.tags} labels={d.tags} size={26} />}
            <span className="text-[14px] text-muted leading-snug line-clamp-2">{p.summary}</span>
            <span className="text-[13px] text-muted-2 mt-auto pt-1 flex flex-wrap gap-x-3">
              <span>{p.meta}</span>
              {p.tripUrl && <a href={p.tripUrl} target="_blank" rel="noopener noreferrer" className="text-cobalt font-semibold">Trip.com ↗</a>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
