'use client';
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { preload } from 'react-dom';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { fmt } from '@/lib/i18n';
import { search, searchEntries, type SearchData, type SearchEntry, type SearchKind } from '@/lib/search';
import type { Locale } from '@/lib/types';

type Text = {
  label: string; placeholder: string; hint: string; none: string; close: string; count: string;
  loading: string; failed: string; tryAgain: string; viewAll: string; kinds: Record<SearchKind, string>;
};
const FIRST = 40;

// Kept while the visitor moves around the site, so coming back to Search doesn't load it again.
const loaded = new Map<Locale, Promise<SearchEntry[]>>();
const dataFile = (lang: Locale) => `/${lang}/search/data.json`;
function loadEntries(lang: Locale) {
  let entries = loaded.get(lang);
  if (!entries) {
    entries = fetch(dataFile(lang)).then((r) => {
      if (!r.ok) throw new Error(`Search data: ${r.status}`);
      return r.json() as Promise<SearchData>;
    }).then((data) => searchEntries(data, lang));
    entries.catch(() => loaded.delete(lang));
    loaded.set(lang, entries);
  }
  return entries;
}

export function Search({ lang, t }: { lang: Locale; t: Text }) {
  // The same request as in loadEntries, started before this page's scripts have loaded. It must be here:
  // in page.tsx, a link to Search on any other page would make the browser download it there as well.
  preload(dataFile(lang), { as: 'fetch', crossOrigin: 'anonymous' });
  const input = useRef<HTMLInputElement>(null);
  // Show the searched words in the box, also after the browser's back button. Never replace what someone is typing.
  const showQuery = useCallback((q: string) => {
    if (input.current && document.activeElement !== input.current) input.current.value = q;
  }, []);
  return (
    <div className="flex flex-col gap-4">
      <form action="" className="flex gap-2 max-w-[640px]" role="search" onSubmit={(e) => {
        e.preventDefault();
        window.history.pushState(null, '', `?${new URLSearchParams({ q: input.current?.value.trim() ?? '' })}`);
        // Put the phone keyboard away so the results show.
        input.current?.blur();
      }}>
        <label htmlFor="q2" className="sr-only">{t.label}</label>
        <input ref={input} id="q2" name="q" type="search" autoComplete="off" placeholder={t.placeholder} className="flex-1 min-w-0 h-12 px-4 rounded-full border border-line bg-white" />
        <button className="h-12 px-6 rounded-full bg-cobalt text-white font-semibold">{t.label}</button>
      </form>
      {/* The results fill in below, so keep the footer out of the first screen. */}
      <div className="flex flex-col gap-4 min-h-[75vh]">
        <Suspense><Results lang={lang} t={t} onQuery={showQuery} /></Suspense>
      </div>
    </div>
  );
}

function Results({ lang, t, onQuery }: { lang: Locale; t: Text; onQuery: (q: string) => void }) {
  const q = (useSearchParams().get('q') ?? '').trim();
  const [entries, setEntries] = useState<SearchEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [allFor, setAllFor] = useState('');
  useEffect(() => onQuery(q), [q, onQuery]);
  useEffect(() => {
    let on = true;
    loadEntries(lang).then((e) => { if (on) setEntries(e); }, () => { if (on) setFailed(true); });
    return () => { on = false; };
  }, [lang, attempt]);
  const { hits, close } = useMemo(() => (entries ? search(entries, q) : { hits: [], close: false }), [entries, q]);
  const shown = allFor === q ? hits : hits.slice(0, FIRST);

  const message = !q ? t.hint
    : failed ? t.failed
    : !entries ? t.loading
    : !hits.length ? `${fmt(t.none, { q })} ${t.hint}`
    : fmt(close ? t.close : t.count, { q, n: hits.length });
  return (
    <>
      <p role="status" className="text-muted">{message}</p>
      {q && failed && (
        <button type="button" onClick={() => { setFailed(false); setAttempt((n) => n + 1); }}
          className="self-start h-11 px-5 rounded-full border border-line bg-white font-semibold text-cobalt hover:border-mist">{t.tryAgain}</button>
      )}
      <ul className="flex flex-col gap-2">
        {shown.map((h) => (
          <li key={h.href}>
            <Link href={h.href} className="flex items-center gap-3 bg-white border border-line rounded-[18px] p-4 no-underline text-ink hover:border-mist">
              <span className="shrink-0 w-20 text-[12px] font-bold uppercase tracking-wide text-cobalt">{t.kinds[h.kind]}</span>
              <span className="min-w-0"><span className="block font-semibold">{h.title}</span><span className="block text-[13px] text-muted truncate">{h.sub}</span></span>
            </Link>
          </li>
        ))}
      </ul>
      {shown.length < hits.length && (
        <button type="button" onClick={() => setAllFor(q)}
          className="self-center h-12 px-7 rounded-full border border-line bg-white font-semibold text-cobalt hover:border-mist">{t.viewAll} ({hits.length})</button>
      )}
    </>
  );
}
