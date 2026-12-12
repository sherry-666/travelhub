'use client';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { fmt, type Dict } from '@/lib/i18n';

export type SearchItem = { kind: 'city' | 'sight' | 'creator' | 'video'; title: string; sub: string; href: string; text: string };

const norm = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export function SearchResults({ items, d, kindLabels }: { items: SearchItem[]; d: Dict; kindLabels: Record<SearchItem['kind'], string> }) {
  const q = (useSearchParams().get('q') ?? '').trim();
  const terms = norm(q).split(/\s+/).filter(Boolean);
  const hits = terms.length ? items.filter((it) => terms.every((t) => it.text.includes(t))) : [];
  return (
    <div className="flex flex-col gap-4">
      <form action="" className="flex gap-2 max-w-[640px]" role="search">
        <label htmlFor="q2" className="sr-only">{d.nav.searchLabel}</label>
        <input id="q2" name="q" defaultValue={q} placeholder={d.nav.search} className="flex-1 h-12 px-4 rounded-full border border-line bg-white" />
        <button className="h-12 px-6 rounded-full bg-cobalt text-white font-semibold">{d.nav.searchLabel}</button>
      </form>
      {!q && <p className="text-muted">{d.lists.searchHint}</p>}
      {q && !hits.length && <p className="text-muted">{fmt(d.lists.searchNone, { q })} {d.lists.searchHint}</p>}
      <ul className="flex flex-col gap-2">
        {hits.slice(0, 40).map((h) => (
          <li key={h.href}>
            <Link href={h.href} className="flex items-center gap-3 bg-white border border-line rounded-[18px] p-4 no-underline text-ink hover:border-mist">
              <span className="shrink-0 w-20 text-[12px] font-bold uppercase tracking-wide text-cobalt">{kindLabels[h.kind]}</span>
              <span className="min-w-0"><span className="block font-semibold">{h.title}</span><span className="block text-[13px] text-muted truncate">{h.sub}</span></span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
