'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ProvinceIcon } from '@/components/ProvinceIcon';
import { SearchBox } from '@/components/SearchBox';
import { Heart } from '@/components/account/Heart';
import { cityItem } from '@/components/account/items';
import { fmt } from '@/lib/i18n';
import { plain, search } from '@/lib/search';

export type CityCard = {
  id: string; href: string; name: string; zh: string; tint: string; tagline: string; img?: string; position?: string;
  /** "12 places · 30 videos" */
  count: string;
  /** Every name to find it by. */
  names: string[];
};
export type CityGroup = {
  id: string; title: string; zh?: string; icon: string; count: string; cities: CityCard[];
  /** Names of the provinces in the group: searching one of them lists its cities. */
  names: string[];
};

/** Explore page: every city, by province. On phones the provinces are closed until tapped, so the page stays short. */
export function AllCities({ groups, t }: {
  groups: CityGroup[]; t: { search: string; none: string; found: string; close: string };
}) {
  const [query, setQuery] = useState('');
  // The first group (Beijing, Shanghai…) starts open.
  const [open, setOpen] = useState(() => new Set([groups[0]?.id]));
  const entries = useMemo(() => groups.flatMap((g) => g.cities.map((city) =>
    ({ city, kind: 'city' as const, names: city.names.map(plain), within: g.names.map(plain) }))), [groups]);
  const q = query.trim();
  const found = plain(q) ? search(entries, q) : undefined;
  const toggle = (id: string) => setOpen((now) => {
    const next = new Set(now);
    if (!next.delete(id)) next.add(id);
    return next;
  });

  return (
    <div className="flex flex-col gap-6">
      <SearchBox label={t.search} value={query} onChange={setQuery} />
      <p role="status" className={found ? 'text-muted -mt-2' : 'sr-only'}>{found && (found.hits.length ? fmt(found.close ? t.close : t.found, { q, n: found.hits.length }) : t.none)}</p>
      {found ? <Cards cities={found.hits.map((h) => h.city)} /> : (
        <div className="flex flex-col max-sm:divide-y max-sm:divide-line max-sm:bg-white max-sm:border max-sm:border-line max-sm:rounded-[22px] max-sm:px-3 sm:gap-10">
          {groups.map((g) => {
            const shown = open.has(g.id);
            const label = <>
              <ProvinceIcon id={g.icon} size={36} />
              <span className="font-serif text-xl sm:text-2xl leading-tight">{g.title}{g.zh && <span lang="zh" className="font-hanzi text-[14px] text-muted-2 ml-2">{g.zh}</span>}</span>
              <span className="text-[13px] text-muted whitespace-nowrap max-sm:ml-auto">{g.count}</span>
            </>;
            return (
              <section key={g.id} aria-label={g.title}>
                <h3>
                  <button type="button" aria-expanded={shown} aria-controls={`cities-${g.id}`} onClick={() => toggle(g.id)}
                    className="sm:hidden w-full min-h-15 flex items-center gap-3 text-left">
                    {label}
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"
                      className={`shrink-0 text-cobalt transition-transform motion-reduce:transition-none ${shown ? 'rotate-180' : ''}`}><path d="m3 6 5 5 5-5" /></svg>
                  </button>
                  <span className="max-sm:hidden flex items-center gap-3 mb-4">{label}</span>
                </h3>
                <div id={`cities-${g.id}`} className={`max-sm:pb-4 ${shown ? '' : 'max-sm:hidden'}`}><Cards cities={g.cities} /></div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** City tiles. */
export function Cards({ cities }: { cities: CityCard[] }) {
  return (
    <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
      {cities.map((c) => (
        <li key={c.id} className="relative">
          <Link href={c.href} prefetch={false} style={{ backgroundColor: c.tint }}
            className="group relative isolate h-full min-h-36 sm:min-h-44 rounded-[18px] overflow-hidden flex flex-col justify-end p-3 sm:p-4 text-white no-underline">
            <span aria-hidden="true" className="absolute inset-0 -z-20 bg-[url(/creators/ridges.svg)] bg-cover bg-center opacity-75" />
            {c.img && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={c.img} alt="" loading="lazy" decoding="async" style={{ objectPosition: c.position }} className="absolute inset-0 -z-20 w-full h-full object-cover motion-safe:group-hover:scale-105 transition-transform duration-500" />
            )}
            <span className="absolute inset-0 -z-10 bg-linear-to-t from-[#071833f2] via-[#07183399] to-transparent" />
            <span lang="zh" className="font-hanzi text-[14px] drop-shadow-md">{c.zh}</span>
            <span className="font-serif text-xl sm:text-2xl leading-tight wrap-anywhere">{c.name}</span>
            <span className="max-sm:hidden text-[13px] leading-snug mt-1 line-clamp-2">{c.tagline}</span>
            <span className="text-[12px] sm:text-[13px] mt-1">{c.count}</span>
          </Link>
          <Heart item={cityItem(c.id)} label={c.name} onImage small />
        </li>
      ))}
    </ul>
  );
}
