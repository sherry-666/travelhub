'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { MapView, type MapLine, type MapPoint } from './MapView';
import { fmt, mmss, type Dict } from '@/lib/i18n';
import type { Tag } from '@/lib/types';
import { TagIcons } from './TagIcons';
import { Heart } from './account/Heart';
import { SaveMoment } from './account/SaveMoment';
import { momentItem } from './account/items';

export type RouteStop = {
  seq: number; poiId: string; name: string; zh: string; lng: number; lat: number;
  startSec: number; note: string; legToNext: string; sightHref: string; tags: Tag[];
  /** Exact spot unknown: lng/lat are the city centre, so no numbered pin is drawn. */
  approx?: boolean; address?: string;
  /** City of this stop, for saving the moment. */
  cityId?: string;
};

type YTPlayer = { getCurrentTime(): number; seekTo(s: number, allow: boolean): void; playVideo(): void; pauseVideo(): void; destroy(): void };
/** What the YouTube player is doing, from its onStateChange event. */
type YTState = 'idle' | 'playing' | 'paused' | 'ended';
declare global {
  interface Window { YT?: { Player: new (el: HTMLElement, opts: object) => YTPlayer }; onYouTubeIframeAPIReady?: () => void }
}

/** Load the official YouTube IFrame API once. */
function loadYT(): Promise<void> {
  if (window.YT?.Player) return Promise.resolve();
  return new Promise((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { prev?.(); resolve(); };
    if (!document.getElementById('yt-iframe-api')) {
      const s = document.createElement('script');
      s.id = 'yt-iframe-api';
      s.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(s);
    }
  });
}

const SPEEDS = [1, 10, 30];

export function VideoRoute({ d, youtubeVideoId, durationSec, stops, initialT, tint, title, area, videoId, creatorId }: {
  /** For saving moments; leave out to hide the save buttons. */
  videoId?: string; creatorId?: string;
  d: Dict; youtubeVideoId: string | null; durationSec: number; stops: RouteStop[]; initialT: number; tint: string; title: string;
  /** One marker for the city when some stops have no exact spot yet. */
  area?: { lng: number; lat: number; label: string };
}) {
  const [t, setT] = useState(initialT);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(10);
  const player = useRef<YTPlayer | null>(null);
  const ytEl = useRef<HTMLDivElement>(null);
  // Mini player: when the playing video scrolls out of view it keeps playing in a corner box.
  // The iframe never moves in the DOM (only its wrapper's CSS changes), so playback isn't reloaded.
  const slotRef = useRef<HTMLDivElement>(null);
  const [ytState, setYtState] = useState<YTState>('idle');
  const [offscreen, setOffscreen] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  // Paused while out of view, i.e. paused in the mini player: keep the box so it can be resumed there.
  const [pausedAway, setPausedAway] = useState(false);
  const offscreenRef = useRef(false);

  // Real video: the YouTube player drives the time.
  useEffect(() => {
    if (!youtubeVideoId || !ytEl.current) return;
    let alive = true;
    let poll: ReturnType<typeof setInterval> | undefined;
    loadYT().then(() => {
      if (!alive || !ytEl.current || !window.YT) return;
      player.current = new window.YT.Player(ytEl.current, {
        videoId: youtubeVideoId, width: '100%', height: '100%',
        playerVars: { start: Math.floor(initialT), rel: 0, modestbranding: 1, playsinline: 1 },
        events: {
          onStateChange: (e: { data: number }) => {
            // 1 playing, 3 buffering (e.g. right after a seek), 2 paused, 0 ended.
            if (e.data === 1 || e.data === 3) setYtState('playing');
            else if (e.data === 2) { setYtState('paused'); setPausedAway(offscreenRef.current); }
            else if (e.data === 0) setYtState('ended');
          },
        },
      });
      poll = setInterval(() => { const ct = player.current?.getCurrentTime?.(); if (typeof ct === 'number') setT(ct); }, 500);
    });
    return () => { alive = false; clearInterval(poll); player.current?.destroy?.(); player.current = null; };
  }, [youtubeVideoId, initialT]);

  // Watch the video's place on the page; under the sticky header counts as out of view.
  useEffect(() => {
    const el = slotRef.current;
    if (!youtubeVideoId || !el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => {
      const away = e.intersectionRatio < 0.5;
      offscreenRef.current = away;
      setOffscreen(away);
      // Back in view: the mini player may show again next time.
      if (!away) { setDismissed(false); setPausedAway(false); }
    }, { rootMargin: '-72px 0px 0px 0px', threshold: [0, 0.5, 1] });
    io.observe(el);
    return () => io.disconnect();
  }, [youtubeVideoId]);

  // Float only while playing, or after a pause in the mini player itself.
  const floating = offscreen && !dismissed && (ytState === 'playing' || (ytState === 'paused' && pausedAway));

  const closeMini = useCallback(() => { player.current?.pauseVideo?.(); setDismissed(true); }, []);
  const backToVideo = useCallback(() => { slotRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, []);

  // Sample video: a simulated clock drives the time.
  useEffect(() => {
    if (youtubeVideoId || !playing) return;
    const id = setInterval(() => setT((x) => {
      const n = x + 0.25 * speed;
      if (n >= durationSec) { setPlaying(false); return durationSec; }
      return n;
    }), 250);
    return () => clearInterval(id);
  }, [youtubeVideoId, playing, speed, durationSec]);

  const active = useMemo(() => {
    let i = 0;
    stops.forEach((s, k) => { if (s.startSec <= t) i = k; });
    return i;
  }, [stops, t]);

  const seek = useCallback((sec: number, play = true) => {
    setT(sec);
    if (play) setDismissed(false);
    if (player.current) { player.current.seekTo(sec, true); if (play) player.current.playVideo(); }
    else if (play) setPlaying(true);
  }, []);

  // The active stop is highlighted in the list, map and timeline, but the page is never scrolled for it:
  // on phones the list sits below the player, and scrolling to it (on load, on ?t= links or as stops
  // change during playback) pushed the video off screen. Only the user moves the page.

  const anyApprox = stops.some((s) => s.approx);
  const points: MapPoint[] = useMemo(() => [
    ...stops.flatMap((s, i) => s.approx ? [] : [{
      id: String(i), lng: s.lng, lat: s.lat, number: s.seq, ariaLabel: `${s.seq}. ${s.name}`,
      color: i <= active ? '#1F4FA8' : '#8FB3E6', active: i === active, tag: s.name,
    }]),
    ...(anyApprox && area ? [{ id: 'area', lng: area.lng, lat: area.lat, ariaLabel: area.label, size: 22, color: '#1F4FA8', active: true, tag: area.label }] : []),
  ], [stops, active, anyApprox, area]);
  const lines: MapLine[] = useMemo(() => {
    const exact = stops.map((s, i) => ({ s, i })).filter((x) => !x.s.approx);
    const c = (xs: typeof exact) => xs.map(({ s }) => [s.lng, s.lat] as [number, number]);
    return [
      { id: 'ahead', coords: c(exact.filter((x) => x.i >= active)), color: '#8FB3E6', width: 3.5, dashed: true },
      { id: 'done', coords: c(exact.filter((x) => x.i <= active)), color: '#1F4FA8', width: 4.5 },
    ].filter((l) => l.coords.length > 1);
  }, [stops, active]);

  const cur = stops[active];
  const pct = (sec: number) => `${Math.min(100, (sec / durationSec) * 100)}%`;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr] items-start">
        <div className="flex flex-col gap-3">
          {youtubeVideoId ? (
            <div ref={slotRef} className="relative aspect-video rounded-[18px] bg-line-soft">
              <div role={floating ? 'region' : undefined} aria-label={floating ? d.video.miniPlayer : undefined}
                className={floating
                  ? 'fixed z-40 right-3 bottom-3 sm:right-6 sm:bottom-6 w-[min(66vw,300px)] sm:w-[380px] flex flex-col rounded-[16px] overflow-hidden bg-ink shadow-[0_12px_32px_rgba(16,34,63,.32)] ring-1 ring-black/10'
                  : 'absolute inset-0 flex flex-col rounded-[18px] overflow-hidden bg-ink'}>
                <div className={floating ? 'flex items-center gap-1 h-9 pl-3 pr-1 text-white' : 'hidden'}>
                  <span className="flex-1 min-w-0 truncate text-[13px] opacity-90">{title}</span>
                  <button type="button" onClick={backToVideo} aria-label={d.video.backToVideo} title={d.video.backToVideo}
                    className="h-8 w-8 grid place-items-center rounded-full hover:bg-white/15">
                    <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
                  </button>
                  <button type="button" onClick={closeMini} aria-label={d.video.closeMini} title={d.video.closeMini}
                    className="h-8 w-8 grid place-items-center rounded-full hover:bg-white/15">
                    <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
                  </button>
                </div>
                <div className={floating ? 'aspect-video' : 'flex-1'}><div ref={ytEl} className="w-full h-full" /></div>
              </div>
            </div>
          ) : (
            <div className="relative aspect-video rounded-[18px] overflow-hidden text-white flex flex-col justify-between p-5" style={{ background: tint }}>
              <svg viewBox="0 0 400 60" preserveAspectRatio="none" className="absolute bottom-0 left-0 w-full h-16 opacity-40" aria-hidden="true">
                <path d="M0 30 Q 25 10 50 30 T 100 30 T 150 30 T 200 30 T 250 30 T 300 30 T 350 30 T 400 30" fill="none" stroke="#fff" strokeWidth="2" />
              </svg>
              <span className="self-start bg-white/95 text-ink text-xs font-bold px-2 py-1 rounded-md">{d.video.samplePlayer}</span>
              <div className="relative flex flex-col gap-1">
                <span className="text-sm opacity-80">{mmss(Math.floor(t))} / {mmss(durationSec)}</span>
                <span className="font-serif text-[26px] sm:text-[32px] leading-tight">{cur.seq}. {cur.name}</span>
                <span lang="zh" className="font-hanzi opacity-80">{cur.zh}</span>
              </div>
              <div className="relative flex items-center gap-2">
                <button type="button" onClick={() => setPlaying((p) => !p)} className="h-11 px-5 rounded-full bg-white text-ink font-semibold">
                  {playing ? `❚❚ ${d.video.pauseSim}` : `▶ ${d.video.playSim}`}
                </button>
                <div role="group" aria-label={d.video.speed} className="flex gap-1 bg-black/20 rounded-full p-1">
                  {SPEEDS.map((s) => (
                    <button key={s} type="button" aria-pressed={speed === s} onClick={() => setSpeed(s)}
                      className={`h-9 min-w-11 px-2 rounded-full text-sm font-semibold ${speed === s ? 'bg-white text-ink' : 'text-white'}`}>{s}×</button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Timeline with a tick for every stop. */}
          <div className="relative h-11 flex items-center">
            <div className="absolute inset-x-0 h-2 rounded-full bg-line" />
            <div className="absolute left-0 h-2 rounded-full bg-cobalt" style={{ width: pct(t) }} />
            {stops.map((s, i) => (
              <button key={i} type="button" onClick={() => seek(s.startSec)} aria-label={`${fmt(d.video.play, { t: mmss(s.startSec) })}: ${s.name}`}
                className="absolute -translate-x-1/2 w-6 h-11 flex items-center justify-center" style={{ left: pct(s.startSec) }}>
                <span className={`w-3.5 h-3.5 rounded-full border-2 border-white shadow ${i <= active ? 'bg-cobalt' : 'bg-mist'}`} />
              </button>
            ))}
            {!youtubeVideoId && (
              <input type="range" min={0} max={durationSec} step={1} value={Math.floor(t)} aria-label={title}
                onChange={(e) => seek(Number(e.target.value), false)}
                className="absolute inset-x-0 opacity-0 h-11 cursor-pointer" style={{ zIndex: 0 }} />
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 justify-between">
            <p className="text-sm text-muted" aria-live="polite">{fmt(d.video.stopOf, { n: active + 1, total: stops.length })}</p>
            <div className="flex flex-wrap gap-2">
              {videoId && creatorId && cur && (
                <SaveMoment item={momentItem(videoId, t, cur.cityId, creatorId, cur.poiId)} />
              )}
              <button type="button" disabled={active === 0} onClick={() => seek(stops[active - 1].startSec)}
                className="h-11 px-4 rounded-full border border-line bg-white font-semibold disabled:opacity-40">← {d.video.prev}</button>
              <button type="button" disabled={active === stops.length - 1} onClick={() => seek(stops[active + 1].startSec)}
                className="h-11 px-4 rounded-full bg-cobalt text-white font-semibold disabled:opacity-40">{d.video.next} →</button>
            </div>
          </div>
          {!youtubeVideoId && <p className="text-[13px] text-muted bg-[#FFF8EA] border border-[#F0DDB4] rounded-[14px] p-3">{d.video.samplePlayerNote}</p>}
        </div>

        <div className="bg-white border border-line rounded-[28px] p-3 flex flex-col gap-2 lg:sticky lg:top-24">
          <MapView points={points} lines={lines} fitKey="route" label={d.video.routeTitle} className="h-[360px] lg:h-[460px]"
            onPointClick={(id) => { const s = stops[Number(id)]; if (s) seek(s.startSec); }} />
          <div className="flex flex-wrap gap-4 text-[13px] text-muted px-1">
            <span className="flex items-center gap-2"><svg width="26" height="6" aria-hidden="true"><line x1="1" y1="3" x2="25" y2="3" stroke="#1F4FA8" strokeWidth="4" strokeLinecap="round" /></svg>{d.video.watched}</span>
            <span className="flex items-center gap-2"><svg width="26" height="6" aria-hidden="true"><line x1="1" y1="3" x2="25" y2="3" stroke="#8FB3E6" strokeWidth="3" strokeDasharray="2 5" strokeLinecap="round" /></svg>{d.video.ahead}</span>
            <span>{d.common.straightLines}</span>
          </div>
          {anyApprox && <p className="text-[13px] text-muted px-1">{d.common.approxMap}</p>}
        </div>
      </div>

      <section aria-labelledby="route-h" className="flex flex-col gap-3">
        <h2 id="route-h" className="font-serif text-3xl">{d.video.routeTitle}</h2>
        <ol className="flex flex-col">
          {stops.map((s, i) => (
            <li key={i} data-i={i} className="grid grid-cols-[44px_1fr] gap-3">
              <div className="flex flex-col items-center">
                <span className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold ${i === active ? 'bg-cobalt text-white ring-4 ring-[rgba(31,79,168,.2)]' : i < active ? 'bg-cobalt text-white' : 'bg-white border-2 border-mist text-cobalt'}`}>{s.seq}</span>
                {i < stops.length - 1 && <span className={`flex-1 w-0.5 my-1 ${i < active ? 'bg-cobalt' : 'border-l-2 border-dashed border-mist'}`} />}
              </div>
              <div className={`mb-3 rounded-[18px] border p-4 ${i === active ? 'bg-white border-cobalt' : 'bg-white border-line'}`} aria-current={i === active ? 'step' : undefined}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-semibold text-[17px] flex flex-wrap items-center gap-2"><TagIcons tags={s.tags} labels={d.tags} size={26} /><span>{s.name} <span lang="zh" className="font-hanzi text-sm text-muted">{s.zh}</span></span></h3>
                  <div className="flex items-center gap-2">
                    {videoId && creatorId && (
                      <Heart item={momentItem(videoId, s.startSec, s.cityId, creatorId, s.poiId)} label={`${s.name} ${mmss(s.startSec)}`} small />
                    )}
                    <Link href={s.sightHref} className="h-9 px-3 rounded-full border border-line text-sm font-semibold inline-flex items-center no-underline text-ink hover:border-mist">{d.city.sightGuide}</Link>
                    <button type="button" onClick={() => seek(s.startSec)} className="h-9 px-3 rounded-full bg-line-soft text-cobalt text-sm font-semibold">▶ {fmt(d.video.play, { t: mmss(s.startSec) })}</button>
                  </div>
                </div>
                {s.note && <p className="text-[15px] text-muted mt-1.5 leading-relaxed">{s.note}</p>}
                {s.address && <p className="text-[13px] text-muted-2 mt-1.5">{d.common.signAddress}: <span lang="zh" className="font-hanzi">{s.address}</span></p>}
                {s.legToNext && i < stops.length - 1 && <p className="text-[13px] text-muted-2 mt-2">→ {s.legToNext}</p>}
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
