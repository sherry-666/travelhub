'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ProvinceIcon } from './ProvinceIcon';
import type { ProvinceCities } from './ProvinceMap';
import NAMES from '@/lib/provinceNames.json';
import { matchProvinces, QUESTIONS, TOPICS, type Ratings, type Topic } from '@/lib/favoritesQuiz';
import { fmt, type Dict } from '@/lib/i18n';
import type { Locale } from '@/lib/types';

type Name = { zh: string; en: string; es?: string; fr?: string; name: string; intro?: Record<Locale, string> };
const N = NAMES as Record<string, Name>;
const START = 3; // each slider starts in the middle

/** Explore → Find my favorites: rate each topic 1–5 on a slider, then see the best-fitting provinces. */
export function FavoritesQuiz({ d, lang, cities }: { d: Dict; lang: Locale; cities: ProvinceCities }) {
  const t = d.explore;
  const total = TOPICS.length;
  const [step, setStep] = useState(-1); // -1 intro, 0..total-1 questions, total = results
  const [ratings, setRatings] = useState<Ratings>({});
  const scale = [t.scale1, t.scale2, t.scale3, t.scale4, t.scale5];

  if (step < 0) {
    return (
      <div className="bg-white border border-line rounded-[22px] p-6 sm:p-8 flex flex-col gap-4 max-w-[640px]">
        <h2 className="font-serif text-3xl">{t.findTitle}</h2>
        <p className="text-[15px] text-muted">{fmt(t.findSub, { n: total })}</p>
        <button type="button" onClick={() => setStep(0)}
          className="self-start h-11 px-6 rounded-full bg-cobalt text-white font-semibold hover:bg-cobalt-dark">{t.start}</button>
      </div>
    );
  }

  if (step < total) {
    const topic = TOPICS[step];
    const v = ratings[topic] ?? START;
    const set = (n: number) => setRatings((r) => ({ ...r, [topic]: n }));
    const last = step === total - 1;
    return (
      <div className="bg-white border border-line rounded-[22px] p-6 sm:p-8 flex flex-col gap-6 max-w-[640px]">
        <div className="flex flex-col gap-2">
          <p className="text-[13px] font-semibold text-muted">{fmt(t.qOf, { i: step + 1, n: total })}</p>
          <div className="h-1.5 rounded-full bg-line-soft overflow-hidden" aria-hidden="true">
            <div className="h-full bg-cobalt rounded-full transition-[width] duration-300" style={{ width: `${((step + 1) / total) * 100}%` }} />
          </div>
        </div>
        <h2 id="quiz-q" className="font-serif text-[28px] leading-tight min-h-[2.5em]">{QUESTIONS[topic].q[lang]}</h2>
        <div className="flex flex-col gap-3">
          <p className="text-center font-serif text-[22px] text-cobalt" aria-live="polite">{v} · {scale[v - 1]}</p>
          <input type="range" min={1} max={5} step={1} value={v} onChange={(e) => set(Number(e.target.value))}
            aria-labelledby="quiz-q" aria-valuetext={`${v}, ${scale[v - 1]}`}
            className="w-full h-2 accent-cobalt cursor-pointer" />
          <div className="grid grid-cols-5 text-center">
            {scale.map((label, i) => (
              <button key={i} type="button" onClick={() => set(i + 1)} tabIndex={-1}
                className={`flex flex-col items-center gap-0.5 text-[12px] leading-tight ${v === i + 1 ? 'text-cobalt font-semibold' : 'text-muted'}`}>
                <span className="text-[15px] font-semibold">{i + 1}</span>
                <span className={i === 0 || i === 4 ? '' : 'hidden sm:block'}>{label}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="flex justify-between gap-3">
          <button type="button" onClick={() => setStep(step - 1)}
            className="h-11 px-5 rounded-full border border-line bg-white font-semibold hover:border-mist">{t.back}</button>
          <button type="button" onClick={() => { set(v); setStep(step + 1); }}
            className="h-11 px-6 rounded-full bg-cobalt text-white font-semibold hover:bg-cobalt-dark">{last ? t.seeMatches : t.next}</button>
        </div>
      </div>
    );
  }

  const liked = TOPICS.some((x) => (ratings[x] ?? START) > 1);
  const full = Object.fromEntries(TOPICS.map((x) => [x, ratings[x] ?? START])) as Ratings;
  const top = liked ? matchProvinces(full, (id) => cities[id]?.length ?? 0).slice(0, 3) : [];
  const list = (xs: Topic[]) => {
    const w = xs.map((x) => QUESTIONS[x].short[lang]);
    return w.length > 1 ? `${w.slice(0, -1).join(', ')} ${t.and} ${w[w.length - 1]}` : w[0] ?? '';
  };
  const restart = () => { setRatings({}); setStep(-1); };

  return (
    <div className="flex flex-col gap-4">
      <h2 className="font-serif text-3xl">{t.resultsTitle}</h2>
      {!top.length ? <p className="text-[15px] text-muted">{t.noneLiked}</p> : (
        <ol className="grid gap-4 grid-cols-1 md:grid-cols-3">
          {top.map((m, i) => {
            const n = N[m.id];
            const cs = cities[m.id] ?? [];
            return (
              <li key={m.id} className="bg-white border border-line rounded-[22px] p-5 flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <ProvinceIcon id={m.id} size={52} />
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <p className="text-[12px] font-semibold text-cobalt">#{i + 1}</p>
                    <p className="font-serif text-[21px] leading-tight">{n.name.replace('\n', ' ')}</p>
                    <p className="text-[12.5px] text-muted"><span lang="zh" className="font-hanzi">{n.zh}</span> · {n[lang] ?? n.en}</p>
                  </div>
                </div>
                {n.intro && <p className="text-[14px] leading-snug">{n.intro[lang] ?? n.intro.en}</p>}
                {m.because.length > 0 && <p className="text-[13px] text-muted">{fmt(t.because, { list: list(m.because) })}</p>}
                {cs.length > 0 && (
                  <div className="flex flex-col gap-1 mt-auto">
                    <p className="text-[12px] font-semibold text-muted">{t.citiesHere}</p>
                    <ul className="flex flex-wrap gap-x-3 gap-y-1 text-[14px] font-semibold">
                      {cs.map((c) => <li key={c.href}><Link href={c.href}>{c.name}</Link></li>)}
                    </ul>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
      <div className="flex gap-3">
        <button type="button" onClick={() => setStep(total - 1)}
          className="h-11 px-5 rounded-full border border-line bg-white font-semibold hover:border-mist">{t.back}</button>
        <button type="button" onClick={restart}
          className="h-11 px-6 rounded-full bg-cobalt text-white font-semibold hover:bg-cobalt-dark">{t.again}</button>
      </div>
    </div>
  );
}
