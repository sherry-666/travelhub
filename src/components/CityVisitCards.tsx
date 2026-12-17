'use client';
import { useState } from 'react';
import { fmt, type Dict } from '@/lib/i18n';

export type CityVisitCard = {
  id: string; name: string; zh: string; tint: string; href: string; intro: string; img?: string;
};

function searchable(text: string) {
  return text.normalize('NFD').toLowerCase().replace(/[\p{M}’'\s-]/gu, '');
}

export function CityVisitCards({ cards, d, videoCount, onPick }: {
  cards: CityVisitCard[]; d: Dict; videoCount: (id: string) => number; onPick: (id: string) => void;
}) {
  const [query, setQuery] = useState('');
  const shown = cards.filter(c => searchable(`${c.name} ${c.zh} ${c.id}`).includes(searchable(query)));
  return (
    <div className="flex flex-col gap-4">
      <label className="flex gap-2 items-center border border-line focus-within:border-cobalt px-4 rounded-full bg-white sm:max-w-sm text-muted">
        <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="10" cy="10" r="7" /><path d="m15 15 6 6" />
        </svg>
        <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder={d.creator.search}
          aria-label={d.creator.search} className="min-w-0 w-full h-11 text-ink placeholder:text-muted-2" />
      </label>
      {!shown.length && <p role="status" className="text-muted">{d.creator.noCities}</p>}
      <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
        {shown.map(c => {
          const n = videoCount(c.id);
          return (
            <li key={c.id}>
              <button type="button" onClick={() => onPick(c.id)} style={{ backgroundColor: c.tint }}
                className="group w-full relative isolate rounded-[18px] overflow-hidden min-h-36 sm:min-h-44 h-full flex flex-col justify-end p-3 sm:p-4 text-left text-white">
                <span aria-hidden="true" className="absolute inset-0 -z-20 bg-[url(/creators/ridges.svg)] bg-cover bg-center opacity-75" />
                {c.img && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.img} alt="" loading="lazy" onError={e => { e.currentTarget.style.display = 'none'; }} className="absolute inset-0 -z-20 w-full h-full object-cover motion-safe:group-hover:scale-105 transition-transform duration-500" />
                )}
                <span className="absolute inset-0 -z-10 bg-linear-to-t from-[#071833f2] via-[#07183355] to-transparent" />
                <span lang="zh" className="font-hanzi text-[14px] drop-shadow-md">{c.zh}</span>
                <span className="font-serif text-xl sm:text-2xl leading-tight wrap-anywhere">{c.name}</span>
                <span className="text-[13px] mt-1">{n === 1 ? d.creator.video : fmt(d.common.videos, { n })}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
