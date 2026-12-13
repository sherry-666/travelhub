'use client';
import { useCallback, useMemo, useState } from 'react';
import { useNow } from '@/lib/useNow';
import Link from 'next/link';
import type { MapPoint } from './MapView';
import { InkMap } from './InkMap';
import { Avatar } from './VideoCard';
import { Ago } from './Ago';
import { agoLabels, type Dict } from '@/lib/i18n';
import type { VideoCardData } from '@/lib/view';
import type { Locale } from '@/lib/types';

export type RecentPin = { card: VideoCardData; lng: number; lat: number; placeName: string };

const DAY = 86400_000;

/** Home page big map: videos uploaded in the last 7 days; a click on a dot opens a card at the dot. */
export function HomeExplorer({ d, lang, recent }: { d: Dict; lang: Locale; recent: RecentPin[] }) {
  const [selected, setSelected] = useState<string | null>(null);
  const now = useNow();
  const labels = agoLabels(d);
  const close = useCallback(() => setSelected(null), []);

  // The server sends roughly the last week; the browser trims to exactly 7 days by its own clock.
  const pins = useMemo(
    () => (now == null ? recent : recent.filter((r) => now - Date.parse(r.card.publishedAt) < 7 * DAY)),
    [recent, now],
  );
  const sel = pins.find((r) => r.card.id === selected) ?? null;

  const points: MapPoint[] = useMemo(() => pins.map((r, i) => ({
    id: r.card.id, lng: r.lng, lat: r.lat, ariaLabel: `${r.card.title}, ${r.card.creatorName}`,
    color: '#1F4FA8', size: 18, pulse: true, twinkle: true,
    // Each dot breathes at its own pace (5.5 to 9.5 s) and starts at a different moment.
    period: +(5.5 + ((i * 1.37) % 4)).toFixed(2), delay: -+((i * 2.3) % 6).toFixed(2),
    active: r.card.id === selected,
  })), [pins, selected]);

  const popup = sel && (
    <div className="flex flex-col gap-2.5 text-ink">
      <Link href={sel.card.href} className="flex gap-3 no-underline text-ink group">
        <span className="relative shrink-0 w-[104px] aspect-video rounded-[10px] overflow-hidden" style={{ background: sel.card.tint }}>
          {sel.card.youtubeVideoId && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`https://i.ytimg.com/vi/${sel.card.youtubeVideoId}/mqdefault.jpg`} alt="" className="absolute inset-0 w-full h-full object-cover" />
          )}
        </span>
        <span className="min-w-0 font-semibold text-[14px] leading-snug line-clamp-3 group-hover:underline">{sel.card.title}</span>
      </Link>
      <div className="flex items-center gap-2 min-w-0">
        <Avatar initials={sel.card.initials} tint={sel.card.tint} src={sel.card.avatar} size={28} />
        <p className="min-w-0 text-[13px] text-muted leading-snug">
          <Link href={sel.card.creatorHref} className="font-semibold text-ink no-underline hover:underline">{sel.card.creatorName}</Link>
          {' · '}{sel.placeName} · <Ago iso={sel.card.publishedAt} t={labels} />
        </p>
      </div>
      <Link href={sel.card.href} className="h-10 px-4 self-start inline-flex items-center rounded-full bg-cobalt text-white text-[14px] font-semibold no-underline hover:bg-cobalt-dark hover:text-white">{d.home.watchRoute} →</Link>
    </div>
  );

  return (
    <section className="flex flex-col gap-4" aria-label={d.home.modeLive}>
      <h2 className="text-lg font-semibold text-ink">{d.home.modeLive}</h2>

      <InkMap points={points} lang={lang} label={d.home.modeLive}
        t={{ zoomIn: d.home.zoomIn, zoomOut: d.home.zoomOut, zoomReset: d.home.zoomReset }}
        onPointClick={(id) => setSelected((s) => (s === id ? null : id))}
        popup={popup} popupFor={selected} onPopupClose={close}>
        {now != null && pins.length === 0 && (
          <p className="absolute left-1/2 top-4 -translate-x-1/2 bg-white/95 border border-line rounded-full px-4 py-2 text-[13px] text-muted pointer-events-none">{d.home.noneThisWeek}</p>
        )}
      </InkMap>

      <p className="flex items-center gap-2 text-[13px] text-muted">
        <span className="w-3.5 h-3.5 rounded-full bg-cobalt border-2 border-white shadow" />{d.home.legendFresh}
      </p>
    </section>
  );
}
