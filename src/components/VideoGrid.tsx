'use client';
import { useEffect, useRef, useState } from 'react';
import { VideoCard } from './VideoCard';
import { Pager, usePaged } from './Pager';
import type { Dict } from '@/lib/i18n';
import type { VideoCardData } from '@/lib/view';
import { VIDEO_LANGS, type VideoLang } from '@/lib/types';

/**
 * Video cards with a language filter and, optionally, a city filter.
 * Each filter is one row that scrolls sideways when it is too long. The language filter only
 * offers languages these videos are in, and is hidden when they are all in one language.
 */
export function VideoGrid({ cards, d, cities, initialLang = 'all', cols = 'lg:grid-cols-3', city: cityProp, onCity, rows }: {
  cards: (VideoCardData & { cityIds?: string[] })[]; d: Dict; cities?: { id: string; name: string }[];
  initialLang?: VideoLang | 'all'; cols?: string;
  /** Pass both to control the city filter from outside (e.g. a map). */
  city?: string; onCity?: (city: string) => void;
  /** Show this many rows at a time, with page buttons under them (needs the default 1/2/3 columns). */
  rows?: number;
}) {
  const [langPick, setLang] = useState<VideoLang | 'all'>(initialLang);
  const [ownCity, setOwnCity] = useState<string>('all');
  const city = cityProp ?? ownCity;
  const setCity = onCity ?? setOwnCity;
  const langs = VIDEO_LANGS.filter((l) => cards.some((c) => c.lang === l));
  // A picked language that none of the current videos have (e.g. after a trip filter) counts as "all".
  const lang = langPick !== 'all' && langs.includes(langPick) ? langPick : 'all';
  const shown = cards.filter((c) => (lang === 'all' || c.lang === lang) && (city === 'all' || c.cityIds?.includes(city)));
  const paged = usePaged(shown, rows, `${lang}|${city}|${cards.length}|${cards[0]?.id ?? ''}`);

  // Keep the picked city chip in view, also when it was picked on a map.
  const cityRow = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = cityRow.current;
    const btn = row?.querySelector<HTMLElement>('button[aria-pressed="true"]');
    if (!row || !btn) return;
    const left = btn.offsetLeft - row.clientWidth / 2 + btn.offsetWidth / 2;
    row.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
  }, [city]);

  const chip = (on: boolean) => `shrink-0 whitespace-nowrap h-9 px-3.5 rounded-full text-sm font-semibold border ${on ? 'bg-cobalt text-white border-cobalt' : 'bg-white text-ink border-line hover:border-mist'}`;
  const row = 'relative flex flex-nowrap gap-2 items-center overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden -mx-4 px-4 sm:mx-0 sm:px-0';
  return (
    <div className="flex flex-col gap-4">
      {(langs.length > 1 || cities) && (
        <div className="flex flex-col gap-3 min-w-0">
          {langs.length > 1 && (
            <div role="group" aria-label={d.lists.filterLang} className={row}>
              <span className="shrink-0 text-sm text-muted mr-1">{d.lists.filterLang}</span>
              <button type="button" aria-pressed={lang === 'all'} className={chip(lang === 'all')} onClick={() => setLang('all')}>{d.common.allLanguages}</button>
              {langs.map((l) => (
                <button key={l} type="button" aria-pressed={lang === l} className={chip(lang === l)} onClick={() => setLang(l)}>{d.langName[l]}</button>
              ))}
            </div>
          )}
          {cities && (
            <div ref={cityRow} role="group" aria-label={d.lists.filterCity} className={row}>
              <span className="shrink-0 text-sm text-muted mr-1">{d.lists.filterCity}</span>
              <button type="button" aria-pressed={city === 'all'} className={chip(city === 'all')} onClick={() => setCity('all')}>{d.common.viewAll}</button>
              {cities.map((c) => (
                <button key={c.id} type="button" aria-pressed={city === c.id} className={chip(city === c.id)} onClick={() => setCity(c.id)}>{c.name}</button>
              ))}
            </div>
          )}
        </div>
      )}
      {shown.length ? (
        <>
          <div className={`grid gap-4 grid-cols-1 sm:grid-cols-2 ${cols}`}>
            {paged.shown.map((v) => <VideoCard key={v.id} v={v} d={d} />)}
          </div>
          <Pager page={paged.page} pages={paged.pages} setPage={paged.setPage} d={d} />
        </>
      ) : (
        <p className="text-muted bg-white border border-line rounded-[18px] p-5">{d.city.noVideos}</p>
      )}
    </div>
  );
}
