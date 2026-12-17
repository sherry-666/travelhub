'use client';
import Link from 'next/link';
import { useState } from 'react';
import type { CreatorProfile } from '@/lib/creatorProfiles';
import { href, type Dict } from '@/lib/i18n';
import type { Locale } from '@/lib/types';
import { CreatorCover } from './CreatorCover';
import { Heart } from './account/Heart';
import { creatorItem } from './account/items';

type Option = { id: string; name: string };

function Filter({ label, value, options, onChange, icon }: {
  label: string; value: string; options: Option[]; onChange: (id: string) => void; icon: string;
}) {
  return (
    <label className={`relative flex gap-1.5 sm:gap-2 items-center border rounded-full h-11 px-2.5 sm:px-4 min-w-0 text-[13px] sm:text-sm font-semibold focus-within:ring-2 focus-within:ring-cobalt ${value ? 'bg-line-soft border-mist text-cobalt' : 'bg-white border-line'}`}>
      <svg aria-hidden="true" className="text-cobalt shrink-0" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d={icon} /></svg>
      <span className="truncate">{options.find(o => o.id === value)?.name ?? label}</span>
      <svg aria-hidden="true" className="ml-auto shrink-0" width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2"><path d="m3 6 5 5 5-5" /></svg>
      <select aria-label={label} className="absolute inset-0 w-full h-full cursor-pointer text-base opacity-0" value={value} onChange={e => onChange(e.target.value)}>
        <option value="">{label}</option>
        {options.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
      </select>
    </label>
  );
}

export function CreatorDirectory({ profiles, cities, d, lang, initialCity, initialStyle }: {
  profiles: CreatorProfile[]; cities: Option[]; d: Dict; lang: Locale; initialCity: string; initialStyle: string;
}) {
  const t = d.creator;
  const styles = [...new Set(profiles.flatMap(p => p.styles))].map(id => ({ id, name: t.styles[id] }));
  const [city, setCity] = useState(initialCity);
  const [style, setStyle] = useState(initialStyle);
  const shown = profiles.filter(p => (!city || p.cityIds.includes(city)) && (!style || p.styles.some(s => s === style)));

  function filter(nextCity: string, nextStyle: string) {
    setCity(nextCity);
    setStyle(nextStyle);
    const url = new URL(window.location.href);
    if (nextCity) url.searchParams.set('city', nextCity); else url.searchParams.delete('city');
    if (nextStyle) url.searchParams.set('style', nextStyle); else url.searchParams.delete('style');
    window.history.replaceState(null, '', url);
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-2.5 max-w-md mb-5">
        <Filter label={t.destination} value={city} options={cities} onChange={id => filter(id, style)}
          icon="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1116 0ZM15 10a3 3 0 11-6 0 3 3 0 016 0Z" />
        <Filter label={t.style} value={style} options={styles} onChange={id => filter(city, id)}
          icon="M22 12a10 10 0 11-20 0 10 10 0 0120 0Zm-5-5-3 7-7 3 3-7Z" />
      </div>
      {(style || city) && <div className="flex items-center justify-between mb-4 text-sm">
        <span role="status">{shown.length ? `${d.lists.creatorsTitle} (${shown.length})` : t.noCreators}</span>
        <button className="text-cobalt font-semibold py-2" onClick={() => filter('', '')}>{t.reset}</button>
      </div>}
      <ul className="grid gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map(c => (
          <li key={c.id} className="relative">
            <Link href={href(lang, `/creator/${c.id}${city ? '?city=' + encodeURIComponent(city) : ''}`)}
              className="group flex flex-col h-full overflow-hidden rounded-card border border-line bg-white text-ink no-underline shadow-[0_4px_16px_#163a7d0b] hover:border-mist">
              <CreatorCover c={c} d={d} />
              <div className="flex flex-col flex-1 gap-3 px-4 py-3.5">
                <div className="flex flex-wrap gap-1.5">
                  {c.styles.map(s => <span key={s} className="rounded-full bg-[#eef4fc] text-cobalt-dark text-[13px] font-semibold px-2.5 py-1">{t.styles[s]}</span>)}
                </div>
                <div className="flex justify-between gap-2 items-center mt-auto text-sm">
                  <span className="text-muted">{d.langName[c.language]}</span>
                  <span className="inline-flex gap-2 font-semibold text-cobalt items-center">{t.view}
                    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12h16M13 5l7 7-7 7" /></svg>
                  </span>
                </div>
              </div>
            </Link>
            {/* Top left of the cover: the brush name sits top right. */}
            <Heart item={creatorItem(c.id)} label={c.name} onImage small style={{ top: c.sample ? 40 : 4, left: 4, right: 'auto' }} />
          </li>
        ))}
      </ul>
    </>
  );
}
