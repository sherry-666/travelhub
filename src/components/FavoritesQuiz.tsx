'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ProvinceIcon } from './ProvinceIcon';
import { CHOICES, matchTrips, PAIRS, SEASONS, type Season, type Topic } from '@/lib/favoritesQuiz';
import { fmt, type Dict } from '@/lib/i18n';
import type { Locale } from '@/lib/types';

/** Site city id → its page link and name in the current language. */
export type CityLinks = Record<string, { href: string; name: string }>;
const MID = 3; // each slider starts in the middle: both equally

const card = 'bg-white border border-line rounded-[22px] p-6 sm:p-8 flex flex-col gap-6 max-w-[680px]';
const primary = 'h-11 px-6 rounded-full bg-cobalt text-white font-semibold hover:bg-cobalt-dark';
const quiet = 'h-11 px-5 rounded-full border border-line bg-white font-semibold hover:border-mist';

/** Explore → Find my favorites: pick a season, slide between pairs of trip styles, see the trips that fit best. */
export function FavoritesQuiz({ d, lang, cities }: { d: Dict; lang: Locale; cities: CityLinks }) {
  const t = d.explore;
  const total = PAIRS.length + 1; // the season, then each pair
  // -1 intro, 0 season, 1..PAIRS.length pairs, total = results
  const [step, setStep] = useState(-1);
  const [season, setSeason] = useState<Season | null>(null);
  const [answers, setAnswers] = useState<number[]>(() => PAIRS.map(() => MID));
  const seasonName = (s: Season) => t[s];
  const months = { spring: t.springMonths, summer: t.summerMonths, autumn: t.autumnMonths, winter: t.winterMonths };

  const progress = (
    <div className="flex flex-col gap-2">
      <p className="text-[13px] font-semibold text-muted">{fmt(t.qOf, { i: step + 1, n: total })}</p>
      <div className="h-1.5 rounded-full bg-line-soft overflow-hidden" aria-hidden="true">
        <div className="h-full bg-cobalt rounded-full transition-[width] duration-300" style={{ width: `${((step + 1) / total) * 100}%` }} />
      </div>
    </div>
  );

  if (step < 0) {
    return (
      <div className={card}>
        <div className="flex flex-col gap-3">
          <h2 className="font-serif text-3xl">{t.findTitle}</h2>
          <p className="text-[15px] text-muted">{fmt(t.findSub, { n: PAIRS.length })}</p>
        </div>
        <button type="button" onClick={() => setStep(0)} className={`self-start ${primary}`}>{t.start}</button>
      </div>
    );
  }

  if (step === 0) {
    const pick = (s: Season | null) => { setSeason(s); setStep(1); };
    const opt = (on: boolean) => `flex flex-col items-start gap-0.5 rounded-[16px] border px-4 py-3 text-left ${on ? 'border-cobalt bg-[#E8EEF7]' : 'border-line bg-white hover:border-mist'}`;
    return (
      <div className={card}>
        {progress}
        <h2 className="font-serif text-[28px] leading-tight">{t.seasonQ}</h2>
        <div className="grid grid-cols-2 gap-3">
          {SEASONS.map((s) => (
            <button key={s} type="button" onClick={() => pick(s)} aria-pressed={season === s} className={opt(season === s)}>
              <span className="font-serif text-[20px]">{seasonName(s)}</span>
              <span className="text-[13px] text-muted">{months[s]}</span>
            </button>
          ))}
          <button type="button" onClick={() => pick(null)} className={`col-span-2 ${opt(false)}`}>
            <span className="font-serif text-[20px]">{t.notSure}</span>
            <span className="text-[13px] text-muted">{t.notSureSub}</span>
          </button>
        </div>
        <button type="button" onClick={() => setStep(-1)} className={`self-start ${quiet}`}>{t.back}</button>
      </div>
    );
  }

  if (step < total) {
    const i = step - 1;
    const { a, b } = PAIRS[i];
    const v = answers[i];
    const set = (n: number) => setAnswers((xs) => xs.map((x, j) => (j === i ? n : x)));
    const la = CHOICES[a].label[lang], lb = CHOICES[b].label[lang];
    const said = v === MID ? t.both : `${Math.abs(v - MID) === 2 ? t.strong : t.lean}: ${v < MID ? la : lb}`;
    const side = (on: boolean, faded: boolean) =>
      `flex items-center justify-center text-center rounded-[16px] border px-3 py-4 min-h-[88px] font-serif text-[18px] leading-snug transition ${on ? 'border-cobalt bg-[#E8EEF7] text-cobalt' : 'border-line bg-white'} ${faded ? 'opacity-50' : ''}`;
    return (
      <div className={card}>
        {progress}
        <h2 id="quiz-q" className="font-serif text-[28px] leading-tight">{t.pairQ}</h2>
        <div className="grid grid-cols-2 gap-3">
          <button type="button" tabIndex={-1} onClick={() => set(1)} className={side(v < MID, v > MID)}>{la}</button>
          <button type="button" tabIndex={-1} onClick={() => set(5)} className={side(v > MID, v < MID)}>{lb}</button>
        </div>
        <div className="flex flex-col gap-2">
          <input type="range" min={1} max={5} step={1} value={v} onChange={(e) => set(Number(e.target.value))}
            aria-label={`${la} / ${lb}`} aria-valuetext={said} className="w-full h-2 accent-cobalt cursor-pointer" />
          <div className="flex justify-between text-[11px] text-muted px-0.5" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((n) => <span key={n} className={n === v ? 'text-cobalt font-semibold' : ''}>●</span>)}
          </div>
          <p className="text-center text-[15px] font-semibold text-cobalt min-h-[1.5em]" aria-live="polite">{said}</p>
        </div>
        <div className="flex justify-between gap-3">
          <button type="button" onClick={() => setStep(step - 1)} className={quiet}>{t.back}</button>
          <button type="button" onClick={() => setStep(step + 1)} className={primary}>{step === total - 1 ? t.seeMatches : t.next}</button>
        </div>
      </div>
    );
  }

  const top = matchTrips(answers, season).slice(0, 3);
  const list = (xs: Topic[]) => {
    const w = xs.map((x) => CHOICES[x].short[lang]);
    return w.length > 1 ? `${w.slice(0, -1).join(', ')} ${t.and} ${w[w.length - 1]}` : w[0] ?? '';
  };
  const restart = () => { setAnswers(PAIRS.map(() => MID)); setSeason(null); setStep(-1); };

  return (
    <div className="flex flex-col gap-4">
      <h2 className="font-serif text-3xl">{t.resultsTitle}</h2>
      <ol className="grid gap-4 grid-cols-1 md:grid-cols-3">
        {top.map((m, i) => {
          const { trip } = m;
          const cs = trip.cities.map((id) => cities[id]).filter(Boolean);
          return (
            <li key={trip.id} className="bg-white border border-line rounded-[22px] p-5 flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <ProvinceIcon id={trip.icon} size={52} />
                <div className="flex flex-col gap-0.5 min-w-0">
                  <p className="text-[12px] font-semibold text-cobalt">#{i + 1}</p>
                  <p className="font-serif text-[21px] leading-tight">{trip.name[lang]}</p>
                  <p className="text-[12.5px] text-muted"><span lang="zh" className="font-hanzi">{trip.zh}</span></p>
                </div>
              </div>
              <p className="text-[15px] font-semibold text-cobalt leading-snug">{trip.tagline[lang]}</p>
              <p className="text-[14px] leading-snug">{trip.intro[lang]}</p>
              <div className="flex flex-col gap-0.5 text-[13px] text-muted">
                {m.because.length > 0 && <p>{fmt(t.because, { list: list(m.because) })}</p>}
              </div>
              <div className="flex flex-col gap-1.5">
                <p className="text-[12px] font-semibold text-muted">{t.bestTime}</p>
                <ul className="flex flex-wrap gap-1.5">
                  {SEASONS.map((x, k) => {
                    const fit = trip.seasons[k];
                    return (
                      <li key={x} className={`rounded-full px-2.5 py-1 text-[12.5px] font-semibold border ${fit === 3 ? 'bg-cobalt text-white border-cobalt' : fit === 2 ? 'bg-white text-ink border-line' : 'bg-white text-muted border-line-soft line-through decoration-muted/50'} ${season === x ? 'ring-2 ring-mist ring-offset-1' : ''}`}>
                        {seasonName(x)} <span className={`font-normal ${fit === 3 ? 'text-white/80' : 'text-muted'}`}>{months[x]}</span>
                      </li>
                    );
                  })}
                </ul>
                {season && m.bestSeason && <p className="text-[13px] text-cobalt font-semibold">{fmt(t.bestIn, { season: seasonName(season) })}</p>}
                {season && trip.seasons[SEASONS.indexOf(season)] <= 1 && <p className="text-[13px] text-muted">{fmt(t.seasonPoor, { season: seasonName(season) })}</p>}
              </div>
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
      <div className="flex gap-3">
        <button type="button" onClick={() => setStep(total - 1)} className={quiet}>{t.back}</button>
        <button type="button" onClick={restart} className={primary}>{t.again}</button>
      </div>
    </div>
  );
}
