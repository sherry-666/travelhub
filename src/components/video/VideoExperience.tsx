'use client';
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Zhi_Mang_Xing } from 'next/font/google';
import { fmt, hms, type Dict } from '@/lib/i18n';
import { SaveMoment } from '../account/SaveMoment';
import { momentItem } from '../account/items';
import { NowWatching } from './NowWatching';
import { PlaceCard } from './PlaceCard';
import { PlacesMap } from './PlacesMap';
import { FoldedMapIcon, PinIcon } from './icons';
import type { VideoArea, VideoClip, VideoPlace } from './types';
import styles from './VideoPage.module.css';

// The brush lettering used for Chinese names on the home Recent videos cards.
const brush = Zhi_Mang_Xing({ variable: '--font-card-zh', weight: '400', preload: false });

type YTPlayer = { getCurrentTime(): number; seekTo(s: number, allow: boolean): void; playVideo(): void; pauseVideo(): void; destroy(): void };
/** What the YouTube player is doing, from its onStateChange event. */
type YTState = 'idle' | 'playing' | 'paused' | 'ended';
declare global {
  interface Window { YT?: { Player: new (el: HTMLElement, opts: object) => YTPlayer }; onYouTubeIframeAPIReady?: () => void }
}

const YT_SCRIPT = 'yt-iframe-api';
/** Blocked networks often never answer, so the page stops waiting after this long. */
const YT_WAIT_MS = 8000;

/** Load the official YouTube IFrame API once. Rejects when YouTube refuses or can't be reached. */
function loadYT(attempt: number): Promise<void> {
  if (window.YT?.Player) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { prev?.(); resolve(); };
    let s = document.getElementById(YT_SCRIPT) as HTMLScriptElement | null;
    if (!s) {
      s = document.createElement('script');
      s.id = YT_SCRIPT;
      // A new address each time: for the same one, the browser goes on waiting for the first request.
      s.src = `https://www.youtube.com/iframe_api${attempt > 1 ? `?ver=${attempt}` : ''}`;
      document.head.appendChild(s);
    }
    s.addEventListener('error', reject, { once: true });
  });
}

/** Forget a load that didn't finish, so the next loadYT() asks YouTube again. */
function resetYT() {
  if (window.YT?.Player) return;
  document.getElementById(YT_SCRIPT)?.remove();
  // YouTube's script does nothing the second time while its half-loaded object is there.
  window.YT = undefined;
}

/**
 * The video page below the breadcrumb: player, title (passed in as `header`), Now watching,
 * Save this moment, and the Places / Map tabs. Phones get one column; from 1024px the player side
 * sits left (60%) and the places right (40%).
 *
 * Rules kept from earlier fixes: the page is never scrolled for the user (no scrollIntoView on
 * playback, on ?t= links or when the current place changes), and the YouTube iframe is created once
 * and never moved or remounted: the mini player only changes its wrapper's CSS.
 */
export function VideoExperience({ d, youtubeVideoId, durationSec, initialT, title, header, places, clips, areas, videoId, creatorId, sampleNote }: {
  d: Dict; youtubeVideoId: string | null; durationSec: number; initialT: number; title: string;
  header: ReactNode; places: VideoPlace[]; clips: VideoClip[]; areas: VideoArea[];
  videoId: string; creatorId: string;
  /** Sample videos have no YouTube video; the player box shows this instead. */
  sampleNote?: string;
}) {
  const [t, setT] = useState(initialT);
  const player = useRef<YTPlayer | null>(null);
  const ytEl = useRef<HTMLDivElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const [ytState, setYtState] = useState<YTState>('idle');
  const [ytFailed, setYtFailed] = useState(false);
  const [ytTry, setYtTry] = useState(1);
  const [offscreen, setOffscreen] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  // Paused while out of view, i.e. paused in the mini player: keep the box so it can be resumed there.
  const [pausedAway, setPausedAway] = useState(false);
  const offscreenRef = useRef(false);

  // The YouTube player drives the time.
  useEffect(() => {
    if (!youtubeVideoId || !ytEl.current) return;
    let alive = true;
    let poll: ReturnType<typeof setInterval> | undefined;
    const giveUp = () => { if (alive) setYtFailed(true); };
    const wait = setTimeout(giveUp, YT_WAIT_MS);
    loadYT(ytTry).then(() => {
      clearTimeout(wait);
      if (!alive || !ytEl.current || !window.YT) return;
      setYtFailed(false); // it may still come after the page stopped waiting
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
      // Polling also catches a drag on YouTube's own progress bar, which fires no event of its own.
      poll = setInterval(() => { const ct = player.current?.getCurrentTime?.(); if (typeof ct === 'number') setT(ct); }, 500);
    }, giveUp);
    return () => { alive = false; clearTimeout(wait); clearInterval(poll); player.current?.destroy?.(); player.current = null; };
  }, [youtubeVideoId, initialT, ytTry]);
  const retryYT = () => { resetYT(); setYtFailed(false); setYtTry((n) => n + 1); };

  // Watch the video's place on the page; under the sticky header counts as out of view.
  useEffect(() => {
    const el = slotRef.current;
    if (!youtubeVideoId || !el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => {
      const away = e.intersectionRatio < 0.5;
      offscreenRef.current = away;
      setOffscreen(away);
      if (!away) { setDismissed(false); setPausedAway(false); }
    }, { rootMargin: '-72px 0px 0px 0px', threshold: [0, 0.5, 1] });
    io.observe(el);
    return () => io.disconnect();
  }, [youtubeVideoId]);

  // Float only while playing, or after a pause in the mini player itself.
  const floating = offscreen && !dismissed && (ytState === 'playing' || (ytState === 'paused' && pausedAway));
  const closeMini = useCallback(() => { player.current?.pauseVideo?.(); setDismissed(true); }, []);
  // The one scroll on this page, and only on the user's own tap: back from the mini player.
  const backToVideo = useCallback(() => { slotRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, []);

  const seek = useCallback((sec: number) => {
    setT(sec);
    setDismissed(false);
    if (player.current) { player.current.seekTo(sec, true); player.current.playVideo(); }
  }, []);

  // The clip (chapter) playing now: the last marker at or before the current time; -1 before the first.
  const clipIndex = useMemo(() => {
    let i = -1;
    clips.forEach((c, k) => { if (c.sec <= t + 0.25) i = k; });
    return i;
  }, [clips, t]);
  const activeId = clipIndex >= 0 ? clips[clipIndex].poiId : null;
  const active = places.find((p) => p.poiId === activeId);
  const pct = (sec: number) => `${Math.min(100, (sec / Math.max(durationSec, 1)) * 100)}%`;

  // Tabs. The map is only built the first time its tab opens (so it gets its real size), then kept.
  const [tab, setTab] = useState<'places' | 'map'>('places');
  const [mapOpened, setMapOpened] = useState(false);
  const pick = (next: 'places' | 'map') => { setTab(next); if (next === 'map') setMapOpened(true); };
  const tabKeys = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const next = e.key === 'Home' ? 'places' : e.key === 'End' ? 'map' : tab === 'places' ? 'map' : 'places';
    pick(next);
    document.getElementById(`vt-${next}`)?.focus({ preventScroll: true });
  };

  return (
    <div className={`${brush.variable} ${styles.layout}`}>
      <div className={styles.left}>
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
              <div className={`relative isolate ${floating ? 'aspect-video' : 'flex-1'}`}>
                {/* Behind the player. Always here: YouTube swaps the div below for its iframe, so React must not add anything before it. */}
                <p aria-hidden="true" className="absolute inset-0 -z-10 grid place-items-center text-[14px] text-white/80">{d.lists.searchLoading}</p>
                <div ref={ytEl} className="w-full h-full" />
                {ytFailed && (
                  <div role="alert" className="absolute inset-0 overflow-y-auto bg-ink text-white p-3 sm:p-4 grid [align-content:safe_center] justify-items-center gap-2 sm:gap-3 text-center">
                    <p className="font-semibold text-[16px] sm:text-[18px]">{d.video.ytFailed}</p>
                    <p className="text-[13px] sm:text-[15px] leading-snug text-white/85 max-w-[48ch]">{d.video.ytFailedHint}</p>
                    <div className="flex flex-wrap justify-center gap-2 mt-1 text-[14px] font-semibold">
                      <a href={`https://www.youtube.com/watch?v=${youtubeVideoId}&t=${Math.floor(t)}s`} target="_blank" rel="noopener noreferrer"
                        className="h-10 px-3 sm:px-4 rounded-full bg-white text-cobalt inline-flex items-center no-underline">{d.video.watchOnYt} ↗</a>
                      <button type="button" onClick={retryYT} className="h-10 px-3 sm:px-4 rounded-full border border-white/70 hover:bg-white/15">{d.common.tryAgain}</button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="aspect-video rounded-[18px] bg-line-soft text-muted grid place-items-center p-6 text-center text-[15px]">{sampleNote ?? d.video.samplePlayer}</div>
        )}

        {/* Timeline: a tick where each clip starts. */}
        {clips.length > 0 && (
          <div className={styles.timeline}>
            <div className={styles.track} />
            <div className={styles.progress} style={{ width: pct(t) }} />
            {clips.map((c, i) => {
              const p = places.find((x) => x.poiId === c.poiId);
              return (
                <button key={`${c.poiId}-${c.sec}`} type="button" onClick={() => seek(c.sec)} style={{ left: pct(c.sec) }}
                  aria-label={`${fmt(d.video.play, { t: hms(c.sec) })}: ${p?.name ?? ''}`} className={styles.tick}>
                  <span className={i <= clipIndex ? styles.tickOn : styles.tickOff} />
                </button>
              );
            })}
          </div>
        )}

        {header}

        {places.length > 0 && <NowWatching d={d} places={places} clips={clips} clipIndex={clipIndex} onSeek={seek} />}

        {places.length > 0 && (
          <div className="flex justify-center lg:justify-start">
            <SaveMoment item={momentItem(videoId, t, (active ?? places[0]).cityId, creatorId, activeId)} />
          </div>
        )}
      </div>

      {places.length > 0 && (
        <section className={styles.right} aria-label={d.video.routeTitle}><div className={styles.rightInner}>
          {/* Old links point at #route-h and #places-h; keep both anchors. */}
          <span id="route-h" aria-hidden="true" /><span id="places-h" aria-hidden="true" />
          <div role="tablist" aria-label={d.video.tabsLabel} className={styles.tabs}>
            <button id="vt-places" type="button" role="tab" aria-selected={tab === 'places'} aria-controls="vp-places"
              tabIndex={tab === 'places' ? 0 : -1} onClick={() => pick('places')} onKeyDown={tabKeys} className={styles.tab}>
              <PinIcon size={17} />{d.video.placesTab} <span className="tabular-nums">({places.length})</span>
            </button>
            <button id="vt-map" type="button" role="tab" aria-selected={tab === 'map'} aria-controls="vp-map"
              tabIndex={tab === 'map' ? 0 : -1} onClick={() => pick('map')} onKeyDown={tabKeys} className={styles.tab}>
              <FoldedMapIcon size={17} />{d.video.mapTab}
            </button>
          </div>

          <div id="vp-places" role="tabpanel" aria-labelledby="vt-places" className={styles.placesPanel} hidden={tab !== 'places'}>
            <p className="text-[13px] text-muted mb-3">{d.video.orderNote}</p>
            <ul className={styles.cards}>
              {places.map((p) => (
                <PlaceCard key={p.poiId} p={p} d={d} active={p.poiId === activeId} playing={ytState === 'playing'} onSeek={seek} />
              ))}
            </ul>
          </div>
          <div id="vp-map" role="tabpanel" aria-labelledby="vt-map" hidden={tab !== 'map'}>
            {mapOpened && <PlacesMap d={d} places={places} areas={areas} activeId={activeId} onSeek={seek} />}
          </div>
        </div></section>
      )}
    </div>
  );
}
