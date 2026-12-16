'use client';
import { useState } from 'react';
import { VideoCard } from './VideoCard';
import type { Dict } from '@/lib/i18n';
import type { VideoCardData } from '@/lib/view';
import { LOCALES, type Locale } from '@/lib/types';

/** Video cards with a language filter and, optionally, a city filter. */
export function VideoGrid({ cards, d, cities, initialLang = 'all', cols = 'lg:grid-cols-3', city: cityProp, onCity }: {
  cards: (VideoCardData & { cityIds?: string[] })[]; d: Dict; cities?: { id: string; name: string }[];
  initialLang?: Locale | 'all'; cols?: string;
  /** Pass both to control the city filter from outside (e.g. a map). */
  city?: string; onCity?: (city: string) => void;
}) {
  const [lang, setLang] = useState<Locale | 'all'>(initialLang);
  const [ownCity, setOwnCity] = useState<string>('all');
  const city = cityProp ?? ownCity;
  const setCity = onCity ?? setOwnCity;
  const shown = cards.filter((c) => (lang === 'all' || c.lang === lang) && (city === 'all' || c.cityIds?.includes(city)));
  const chip = (on: boolean) => `h-9 px-3.5 rounded-full text-sm font-semibold border ${on ? 'bg-cobalt text-white border-cobalt' : 'bg-white text-ink border-line hover:border-mist'}`;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-x-6 gap-y-3 items-center">
        <div role="group" aria-label={d.lists.filterLang} className="flex flex-wrap gap-2 items-center">
          <span className="text-sm text-muted mr-1">{d.lists.filterLang}</span>
          <button type="button" aria-pressed={lang === 'all'} className={chip(lang === 'all')} onClick={() => setLang('all')}>{d.common.allLanguages}</button>
          {LOCALES.map((l) => (
            <button key={l} type="button" aria-pressed={lang === l} className={chip(lang === l)} onClick={() => setLang(l)}>{d.langName[l]}</button>
          ))}
        </div>
        {cities && (
          <div role="group" aria-label={d.lists.filterCity} className="flex flex-wrap gap-2 items-center">
            <span className="text-sm text-muted mr-1">{d.lists.filterCity}</span>
            <button type="button" aria-pressed={city === 'all'} className={chip(city === 'all')} onClick={() => setCity('all')}>{d.common.viewAll}</button>
            {cities.map((c) => (
              <button key={c.id} type="button" aria-pressed={city === c.id} className={chip(city === c.id)} onClick={() => setCity(c.id)}>{c.name}</button>
            ))}
          </div>
        )}
      </div>
      {shown.length ? (
        <div className={`grid gap-4 grid-cols-1 sm:grid-cols-2 ${cols}`}>
          {shown.map((v) => <VideoCard key={v.id} v={v} d={d} />)}
        </div>
      ) : (
        <p className="text-muted bg-white border border-line rounded-[18px] p-5">{d.city.noVideos}</p>
      )}
    </div>
  );
}
