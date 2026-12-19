'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ProvinceIcon } from './ProvinceIcon';
import { TripClip, type TripClips, type TripMusicMap } from './TripClip';
import { TripVideo } from './TripVideo';
import { CHOICES, PAIRS, topTrips, SEASONS, type Season, type Topic } from '@/lib/favoritesQuiz';
import { fmt, type Dict } from '@/lib/i18n';
import type { Locale } from '@/lib/types';

/** Site city id → its page link and name in the current language. */
export type CityLinks = Record<string, { href: string; name: string }>;
const MID = 3; // each slider starts in the middle: both equally
/** Every end of a slider has a watercolour picture at public/quiz/<topic>.webp. */
const pic = (x: Topic) => `/quiz/${x}.webp`;
/** How wide the left picture grows at each slider step (1..5); the right one mirrors it. The side you lean to grows. */
const GROW = [0, 7, 6, 5, 4, 3];

/** One layer: the quiz sits straight on the white window, with no card of its own around it. */
const card = 'flex flex-col gap-6 lg:gap-8 max-w-[680px] lg:max-w-none pt-2 sm:pt-0';
const primary = 'h-11 px-6 lg:h-14 lg:px-9 lg:text-[18px] rounded-full bg-cobalt text-white font-semibold hover:bg-cobalt-dark';
const quiet = 'h-11 px-5 lg:h-14 lg:px-8 lg:text-[18px] rounded-full border border-line bg-white font-semibold hover:border-mist';

/**
 * Explore → Find my trip: pick a season, slide between pairs of trip styles, see the trips that fit
 * best. The result cards start face down; Reveal plays a 10-second clip of real photos of that trip,
 * with a piece of local music under it, then turns the card over.
 */
export function FavoritesQuiz({ d, lang, cities, clips, music, videos }: {
  d: Dict; lang: Locale; cities: CityLinks; clips: TripClips; music: TripMusicMap; videos: Record<string, string>;
}) {
  const t = d.explore;
  const total = PAIRS.length + 1; // the season, then each pair
  // -1 intro, 0 season, 1..PAIRS.length pairs, total = results
  const [step, setStep] = useState(-1);
  const [season, setSeason] = useState<Season | null>(null);
  const [answers, setAnswers] = useState<number[]>(() => PAIRS.map(() => MID));
  const [shown, setShown] = useState<string[]>([]); // trip ids whose card is face up
  const [playing, setPlaying] = useState<string | null>(null); // trip id whose clip is playing
  const cardEls = useRef(new Map<string, HTMLLIElement>());
  const audio = useRef<HTMLAudioElement>(null);
  const videoEls = useRef(new Map<string, HTMLVideoElement>()); // each result card's own clip
  const fader = useRef<ReturnType<typeof setInterval> | null>(null);
  const [muted, setMuted] = useState(false);
  const atResults = step === PAIRS.length + 1;
  const top = atResults ? topTrips(answers, season) : [];
  const topIds = top.map((m) => m.trip.id).join(' ');

  // Once the quiz starts, load the slider pictures so each question shows at once.
  useEffect(() => {
    if (step === 0) for (const p of PAIRS) { new Image().src = pic(p.a); new Image().src = pic(p.b); }
  }, [step]);
  // On the results, start loading the matched trips' photos so the clips play without waiting.
  useEffect(() => {
    for (const id of topIds.split(' ').filter(Boolean)) for (const p of clips[id] ?? []) new Image().src = p.src;
  }, [topIds, clips]);
  useEffect(() => { if (playing) cardEls.current.get(playing)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [playing]);
  // Closing the quiz stops the music.
  useEffect(() => {
    const a = audio.current, vs = videoEls.current;
    return () => { if (fader.current) clearInterval(fader.current); a?.pause(); vs.forEach((v) => v.pause()); };
  }, []);

  // Volume fades in and out in steps (phones that don't let a page set the volume just play it).
  const fade = (a: HTMLAudioElement, to: number, ms: number, then?: () => void) => {
    if (fader.current) clearInterval(fader.current);
    const from = a.volume, steps = Math.max(1, Math.round(ms / 50));
    let k = 0;
    fader.current = setInterval(() => {
      k++;
      a.volume = Math.min(1, Math.max(0, from + ((to - from) * k) / steps));
      if (k >= steps) { if (fader.current) clearInterval(fader.current); fader.current = null; then?.(); }
    }, 50);
  };
  // Started from the Reveal tap itself, since browsers only play sound after a tap.
  const startMusic = (id: string) => {
    const m = music[id], a = audio.current;
    if (!m || !a) return;
    a.pause();
    a.src = m.start ? `${m.src}#t=${m.start}` : m.src;
    a.muted = muted;
    a.volume = 0;
    a.play().then(() => fade(a, 0.8, 1000)).catch(() => { /* no sound: the clip plays on silently */ });
  };
  const stopMusic = useCallback(() => {
    const a = audio.current;
    if (a && !a.paused) fade(a, 0, 600, () => a.pause());
  }, []);
  const toggleMute = () => {
    setMuted((m) => {
      if (audio.current) audio.current.muted = !m;
      videoEls.current.forEach((v) => { v.muted = !m; });
      return !m;
    });
  };

  const turnOver = useCallback((id: string) => {
    setPlaying(null);
    setShown((xs) => (xs.includes(id) ? xs : [...xs, id]));
    requestAnimationFrame(() => cardEls.current.get(id)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
  }, []);
  // A trip with a video clip plays it, sound and all, started from the Reveal tap itself.
  const startVideo = (id: string) => {
    const v = videoEls.current.get(id);
    if (!v) return turnOver(id);
    v.muted = muted;
    v.currentTime = 0;
    v.play().catch(() => { v.muted = true; setMuted(true); v.play().catch(() => turnOver(id)); });
  };
  const reveal = (id: string) => {
    if (videos[id]) { startVideo(id); setPlaying(id); return; }
    if ((clips[id]?.length ?? 0) === 0) return turnOver(id);
    startMusic(id);
    setPlaying(id);
  };
  // Watch again: turn a face-up card back to its clip and play it from the start.
  const replay = (id: string) => {
    setShown((xs) => xs.filter((x) => x !== id));
    reveal(id);
  };
  const clipDone = useCallback(() => {
    stopMusic();
    if (playing) { videoEls.current.get(playing)?.pause(); turnOver(playing); }
  }, [playing, turnOver, stopMusic]);

  const seasonName = (s: Season) => t[s];
  const months = { spring: t.springMonths, summer: t.summerMonths, autumn: t.autumnMonths, winter: t.winterMonths };

  const progress = (
    <div className="flex flex-col gap-2">
      <p className="text-[13px] lg:text-[16px] font-semibold text-muted">{fmt(t.qOf, { i: step + 1, n: total })}</p>
      <div className="h-1.5 lg:h-2 rounded-full bg-line-soft overflow-hidden" aria-hidden="true">
        <div className="h-full bg-cobalt rounded-full transition-[width] duration-300" style={{ width: `${((step + 1) / total) * 100}%` }} />
      </div>
    </div>
  );

  if (step < 0) {
    return (
      <div className={card}>
        <div className="flex flex-col gap-3">
          <h2 className="font-serif text-3xl lg:text-5xl">{t.findTitle}</h2>
          <p className="text-[15px] lg:text-[19px] text-muted">{fmt(t.findSub, { n: PAIRS.length })}</p>
        </div>
        <button type="button" onClick={() => setStep(0)} className={`self-start ${primary}`}>{t.start}</button>
      </div>
    );
  }

  if (step === 0) {
    const pick = (s: Season | null) => { setSeason(s); setStep(1); };
    const opt = (on: boolean) => `flex flex-col items-start gap-0.5 rounded-[16px] border px-4 py-3 lg:px-7 lg:py-6 text-left ${on ? 'border-cobalt bg-[#E8EEF7]' : 'border-line bg-white hover:border-mist'}`;
    return (
      <div className={card}>
        {progress}
        <h2 className="font-serif text-[28px] lg:text-[40px] leading-tight">{t.seasonQ}</h2>
        <div className="grid grid-cols-2 gap-3 lg:gap-5">
          {SEASONS.map((s) => (
            <button key={s} type="button" onClick={() => pick(s)} aria-pressed={season === s} className={opt(season === s)}>
              <span className="font-serif text-[20px] lg:text-[28px]">{seasonName(s)}</span>
              <span className="text-[13px] lg:text-[16px] text-muted">{months[s]}</span>
            </button>
          ))}
          <button type="button" onClick={() => pick(null)} className={`col-span-2 ${opt(false)}`}>
            <span className="font-serif text-[20px] lg:text-[28px]">{t.notSure}</span>
            <span className="text-[13px] lg:text-[16px] text-muted">{t.notSureSub}</span>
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
      `flex flex-col overflow-hidden min-w-0 basis-0 text-center rounded-[16px] border transition-all duration-300 ease-out ${on ? 'border-cobalt bg-[#E8EEF7] text-cobalt ring-2 ring-cobalt' : 'border-line bg-white'} ${faded ? 'opacity-50' : ''}`;
    const face = (x: Topic, label: string) => (
      <>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={pic(x)} alt="" width={640} height={640} className="w-full aspect-square object-cover bg-line-soft" />
        <span className="flex flex-1 items-center justify-center px-2 py-2 lg:py-3.5 font-serif text-[14px] lg:text-[21px] leading-snug">{label}</span>
      </>
    );
    return (
      <div className={card}>
        {progress}
        <h2 id="quiz-q" className="font-serif text-[28px] lg:text-[40px] leading-tight">{t.pairQ}</h2>
        <div className="flex items-end gap-3 lg:gap-5 w-full max-w-[460px] lg:max-w-[min(100%,max(480px,calc((82dvh_-_560px)*1.45)))] mx-auto">
          <button type="button" tabIndex={-1} onClick={() => set(1)} style={{ flexGrow: GROW[v] }} className={side(v < MID, v > MID)}>{face(a, la)}</button>
          <button type="button" tabIndex={-1} onClick={() => set(5)} style={{ flexGrow: GROW[6 - v] }} className={side(v > MID, v < MID)}>{face(b, lb)}</button>
        </div>
        <div className="flex flex-col gap-2">
          <input type="range" min={1} max={5} step={1} value={v} onChange={(e) => set(Number(e.target.value))}
            aria-label={`${la} / ${lb}`} aria-valuetext={said} className="w-full h-2 lg:h-3 accent-cobalt cursor-pointer" />
          <div className="flex justify-between text-[11px] lg:text-[14px] text-muted px-0.5" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((n) => <span key={n} className={n === v ? 'text-cobalt font-semibold' : ''}>●</span>)}
          </div>
          <p className="text-center text-[13px] lg:text-[18px] font-semibold text-cobalt min-h-[1.5em]" aria-live="polite">{said}</p>
        </div>
        <div className="flex justify-between gap-3">
          <button type="button" onClick={() => setStep(step - 1)} className={quiet}>{t.back}</button>
          <button type="button" onClick={() => setStep(step + 1)} className={primary}>{step === total - 1 ? t.seeMatches : t.next}</button>
        </div>
      </div>
    );
  }

  const list = (xs: Topic[]) => {
    const w = xs.map((x) => CHOICES[x].short[lang]);
    return w.length > 1 ? `${w.slice(0, -1).join(', ')} ${t.and} ${w[w.length - 1]}` : w[0] ?? '';
  };
  const restart = () => { stopMusic(); setAnswers(PAIRS.map(() => MID)); setSeason(null); setShown([]); setPlaying(null); setStep(-1); };

  return (
    // On desktop the three cards are tall (9:16, the shape of the clips), sized to fit the window's height.
    <div className="flex flex-col gap-4 lg:gap-6 lg:w-full lg:max-w-[calc((82dvh_-_230px)*0.5625*3_+_48px)] lg:mx-auto">
      <h2 className="font-serif text-3xl lg:text-[40px]">{t.resultsTitle}</h2>
      <audio ref={audio} preload="none" className="hidden" />
      <ol className="grid gap-4 lg:gap-6 grid-cols-1 md:grid-cols-3">
        {top.map((m, i) => {
          const { trip } = m;
          const cs = trip.cities.map((id) => cities[id]).filter(Boolean);
          const up = shown.includes(trip.id);
          const on = playing === trip.id;
          // Face down 180°, Reveal turns it to 360° (the clip), the end of the clip on to 540° (the trip).
          const turn = up ? 540 : on ? 360 : 180;
          return (
            <li key={trip.id} ref={(el) => { if (el) cardEls.current.set(trip.id, el); else cardEls.current.delete(trip.id); }}
              className="[perspective:1600px] scroll-mt-4">
            <div className="relative grid h-full lg:aspect-[9/16] lg:min-h-0 lg:grid-rows-[minmax(0,1fr)] transition-transform duration-700 ease-out [transform-style:preserve-3d] motion-reduce:transition-none" style={{ transform: `rotateY(${turn}deg)` }}>
            <div inert={!on} aria-hidden={!on} className="absolute inset-0 [backface-visibility:hidden]">
              {videos[trip.id] ? (
                <TripVideo video={(el) => { if (el) videoEls.current.set(trip.id, el); else videoEls.current.delete(trip.id); }}
                  src={videos[trip.id]} label={fmt(t.videoLabel, { name: trip.name[lang] })} skip={t.skip}
                  onDone={clipDone} muted={muted} toggleMute={toggleMute} muteLabel={muted ? t.unmute : t.mute} />
              ) : on && (clips[trip.id]?.length ?? 0) > 0 && (
                <div className="w-full h-full grid place-items-center rounded-[22px] overflow-hidden bg-ink">
                  <TripClip photos={clips[trip.id]} name={trip.name[lang]} zh={trip.zh}
                    label={fmt(t.clipLabel, { name: trip.name[lang] })} skip={t.skip} onDone={clipDone}
                    sound={music[trip.id] ? { muted, toggle: toggleMute, label: muted ? t.unmute : t.mute, shows: music[trip.id].shows } : undefined} />
                </div>
              )}
            </div>
            <div inert={!up} aria-hidden={!up} className="[grid-area:1/1] [backface-visibility:hidden] [transform:rotateY(180deg)] bg-white border border-line rounded-[22px] p-5 flex flex-col gap-3 overflow-y-auto">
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
              <div className="flex flex-col gap-3 mt-auto">
                {cs.length > 0 && (
                  <div className="flex flex-col gap-1">
                    <p className="text-[12px] font-semibold text-muted">{t.citiesHere}</p>
                    <ul className="flex flex-wrap gap-x-3 gap-y-1 text-[14px] font-semibold">
                      {cs.map((c) => <li key={c.href}><Link href={c.href}>{c.name}</Link></li>)}
                    </ul>
                  </div>
                )}
                {(videos[trip.id] || (clips[trip.id]?.length ?? 0) > 0) && (
                  <button type="button" onClick={() => replay(trip.id)} disabled={playing !== null}
                    aria-label={fmt(t.watchAgainLabel, { name: trip.name[lang] })}
                    className="self-start h-10 pl-3 pr-4 inline-flex items-center gap-2 rounded-full border border-cobalt/30 bg-white text-cobalt text-[14px] font-semibold hover:bg-[#E8EEF7] hover:border-cobalt disabled:opacity-60">
                    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg>
                    {t.watchAgain}
                  </button>
                )}
              </div>
            </div>
            <div inert={up || on} aria-hidden={up || on} className={`[grid-area:1/1] [backface-visibility:hidden] [transform:rotateY(180deg)] min-h-[300px] rounded-[22px] bg-cobalt transition-opacity duration-300 ${up || on ? 'opacity-0 pointer-events-none' : ''} text-white p-5 flex flex-col items-center justify-center gap-4 text-center overflow-hidden relative`}>
              <svg className="absolute inset-x-0 bottom-0 w-full h-24 text-white/15" viewBox="0 0 300 80" preserveAspectRatio="none" aria-hidden="true">
                {[0, 1, 2, 3].map((r) => <path key={r} d={`M0 ${20 + r * 16} q 18.75 -12 37.5 0 t 37.5 0 t 37.5 0 t 37.5 0 t 37.5 0 t 37.5 0 t 37.5 0 t 37.5 0`} fill="none" stroke="currentColor" strokeWidth="2" />)}
              </svg>
              <p className="font-serif text-[56px] leading-none">#{i + 1}</p>
              <p className="text-[14px] text-white/80 max-w-[22ch]">{t.revealHint}</p>
              <button type="button" onClick={() => reveal(trip.id)} disabled={playing !== null} aria-label={fmt(t.hidden, { i: i + 1 }) + ': ' + t.reveal}
                className="relative h-11 px-7 rounded-full bg-white text-cobalt font-semibold hover:bg-ground disabled:opacity-60">{t.reveal}</button>
            </div>
            </div>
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
