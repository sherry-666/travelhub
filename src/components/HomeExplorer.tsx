'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNow } from '@/lib/useNow';
import Link from 'next/link';
import type { MapPoint } from './MapView';
import { InkMap } from './InkMap';
import { Ago } from './Ago';
import { agoLabels, type Dict } from '@/lib/i18n';
import type { VideoCardData } from '@/lib/view';
import type { Locale } from '@/lib/types';

export type RecentPin = { card: VideoCardData; lng: number; lat: number; placeName: string };

type Props = { d: Dict; lang: Locale; recent: RecentPin[] };

export function HomeExplorer(props: Props) {
  const [open, setOpen] = useState(false);
  const { d } = props;
  return (
    <>
      <div className="flex flex-wrap gap-x-3 items-center justify-between">
        <h2 id="recent-videos-title" className="font-serif text-3xl">{d.home.recentVideos}</h2>
        <button type="button" aria-expanded={open} className="py-3 text-cobalt text-sm font-semibold hover:underline"
          onClick={() => setOpen(!open)}>
          {open ? d.explore.close : d.home.showOnMap}
        </button>
      </div>
      {open && <RecentMap {...props} />}
    </>
  );
}

const DAY = 86400_000;

// Teaser cards: now and then a recent video's card pops up at its dot by itself, newest first, in turn.
const TICK = 250;          // ms between checks
const FIRST = 2500;        // wait before the first card
const SHOW = 5000;         // how long a card stays up
const LEAVE = 1200;        // slow fade-out (matches .lx-pop-out)
const GAP = 3000;          // quiet time between cards
const QUIET_AFTER_TOUCH = 10_000; // after the reader touches the map, wait this long before resuming

/** Home page big map: videos uploaded in the last 2 months; a click on a dot opens a card at the dot,
 *  and while nobody is using the map, each recent video's card pops up at its dot in turn. */
function RecentMap({ d, lang, recent }: Props) {
  const [selected, setSelected] = useState<string | null>(null);
  const now = useNow();
  const labels = agoLabels(d);
  const close = useCallback(() => setSelected(null), []);

  // The server sends roughly the last 2 months; the browser trims to exactly 60 days by its own clock.
  const pins = useMemo(
    () => (now == null ? recent : recent.filter((r) => now - Date.parse(r.card.publishedAt) < 60 * DAY)),
    [recent, now],
  );

  // The teaser loop. It pauses while a card the reader opened is up, while the pointer rests on a
  // teaser, for a while after any touch of the map, when the map is off screen or the tab is hidden,
  // and it never runs for readers who ask for reduced motion.
  const [auto, setAuto] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const selectedRef = useRef(selected);
  useEffect(() => { selectedRef.current = selected; }, [selected]);
  const hover = useRef(false);
  const lastTouch = useRef(0);
  const onScreen = useRef(true);
  const turn = useRef(0);
  const order = useMemo(
    () => [...pins].sort((a, b) => Date.parse(b.card.publishedAt) - Date.parse(a.card.publishedAt)).map((r) => r.card.id),
    [pins],
  );
  const orderKey = order.join(',');
  useEffect(() => {
    const el = box.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => { onScreen.current = e.isIntersecting && e.intersectionRatio > 0.4; }, { threshold: [0, 0.4, 1] });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    const ids = orderKey ? orderKey.split(',') : [];
    if (ids.length === 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let phase: 'gap' | 'show' | 'leave' = 'gap';
    let left = FIRST;
    const hide = () => { setAuto(null); setLeaving(false); phase = 'gap'; left = GAP; };
    const iv = setInterval(() => {
      if (selectedRef.current) { if (phase !== 'gap') hide(); return; }
      if (Date.now() - lastTouch.current < QUIET_AFTER_TOUCH) { if (phase !== 'gap') hide(); return; }
      if (document.hidden || !onScreen.current) return;
      if (phase === 'show' && hover.current) return;
      left -= TICK;
      if (left > 0) return;
      if (phase === 'gap') {
        hover.current = false; setAuto(ids[turn.current % ids.length]); setLeaving(false); phase = 'show'; left = SHOW;
      } else if (phase === 'show') {
        setLeaving(true); phase = 'leave'; left = LEAVE;
      } else {
        turn.current += 1; hide();
      }
    }, TICK);
    return () => { clearInterval(iv); setAuto(null); setLeaving(false); };
  }, [orderKey]);

  const shownId = selected ?? auto;
  const isAuto = !selected && !!auto;
  const sel = pins.find((r) => r.card.id === shownId) ?? null;

  const points: MapPoint[] = useMemo(() => pins.map((r, i) => ({
    id: r.card.id, lng: r.lng, lat: r.lat, ariaLabel: `${r.card.title}, ${r.card.creatorName}`,
    color: '#1F4FA8', size: 10, pulse: true, twinkle: true,
    // Each dot breathes at its own pace (5.5 to 9.5 s) and starts at a different moment.
    period: +(5.5 + ((i * 1.37) % 4)).toFixed(2), delay: -+((i * 2.3) % 6).toFixed(2),
    active: r.card.id === shownId,
  })), [pins, shownId]);

  const popup = sel && (
    <div className="flex flex-col gap-1.5 text-ink"
      onPointerEnter={() => { hover.current = true; }} onPointerLeave={() => { hover.current = false; }}>
      <Link href={sel.card.href} className="flex gap-2 no-underline text-ink group">
        <span className="relative shrink-0 w-[72px] aspect-video rounded-[7px] overflow-hidden" style={{ background: sel.card.tint }}>
          {sel.card.youtubeVideoId && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`https://i.ytimg.com/vi/${sel.card.youtubeVideoId}/mqdefault.jpg`} alt="" className="absolute inset-0 w-full h-full object-cover" />
          )}
        </span>
        <span className="min-w-0 font-semibold text-[12.5px] leading-tight line-clamp-2 group-hover:underline">{sel.card.title}</span>
      </Link>
      <p className="min-w-0 text-[11.5px] text-muted leading-snug truncate">
        <Link href={sel.card.creatorHref} className="font-semibold text-ink no-underline hover:underline">{sel.card.creatorName}</Link>
        {' · '}{sel.placeName} · <Ago iso={sel.card.publishedAt} t={labels} />
      </p>
    </div>
  );

  return (
    <section className="flex flex-col gap-4" aria-label={d.home.modeLive}>
      <h2 className="text-lg font-semibold text-ink">{d.home.modeLive}</h2>

      <div ref={box} onPointerDownCapture={(e) => {
        // A press on the teaser card itself (its link) doesn't count as using the map.
        if ((e.target as Element).closest?.('.lx-pop') && isAuto) return;
        lastTouch.current = Date.now();
      }} onWheelCapture={() => { lastTouch.current = Date.now(); }}>
      <InkMap points={points} lang={lang} label={d.home.modeLive}
        t={{ zoomIn: d.home.zoomIn, zoomOut: d.home.zoomOut, zoomReset: d.home.zoomReset }}
        onPointClick={(id) => { setAuto(null); setLeaving(false); setSelected((s) => (s === id ? null : id)); }}
        popup={popup} popupFor={shownId} onPopupClose={isAuto ? undefined : close}
        popupAuto={isAuto} popupLeaving={isAuto && leaving}>
        {now != null && pins.length === 0 && (
          <p className="absolute left-1/2 top-4 -translate-x-1/2 bg-white/95 border border-line rounded-full px-4 py-2 text-[13px] text-muted pointer-events-none">{d.home.noneThisWeek}</p>
        )}
      </InkMap>
      </div>

    </section>
  );
}
