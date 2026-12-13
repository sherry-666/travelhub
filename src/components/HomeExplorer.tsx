'use client';
import { useMemo, useRef, useState } from 'react';
import { useNow } from '@/lib/useNow';
import Link from 'next/link';
import type { MapPoint } from './MapView';
import { InkMap } from './InkMap';
import { VideoCard, Avatar } from './VideoCard';
import { Ago } from './Ago';
import { agoLabels, type Dict } from '@/lib/i18n';
import type { VideoCardData } from '@/lib/view';
import type { Locale } from '@/lib/types';

export type RecentPin = { card: VideoCardData; lng: number; lat: number; placeName: string };

const DAY = 86400_000;

export function HomeExplorer({ d, lang, recent, newest }: {
  d: Dict; lang: Locale; recent: RecentPin[]; newest: VideoCardData[];
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const now = useNow();
  const mapRef = useRef<HTMLDivElement>(null);
  const labels = agoLabels(d);

  const sel = recent.find((r) => r.card.id === selected) ?? null;

  const points: MapPoint[] = useMemo(() => {
    return recent.map((r, i) => {
      const fresh = now != null && now - Date.parse(r.card.publishedAt) < 7 * DAY;
      return {
        id: r.card.id, lng: r.lng, lat: r.lat, ariaLabel: `${r.card.title}, ${r.card.creatorName}`,
        color: fresh ? '#1F4FA8' : '#8FB3E6', size: fresh ? 18 : 14, pulse: fresh, twinkle: true,
        // Each dot breathes at its own pace (5.5 to 9.5 s) and starts at a different moment.
        period: +(5.5 + ((i * 1.37) % 4)).toFixed(2), delay: -+((i * 2.3) % 6).toFixed(2),
        active: r.card.id === selected, tag: r.card.creatorName,
      };
    });
  }, [recent, selected, now]);

  function showOnMap(id: string) {
    setSelected(id);
    mapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  return (
    <>
      <section ref={mapRef} className="flex flex-col gap-4" aria-label={d.home.modeLive}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-ink">{d.home.modeLive}</h2>
          <span className="text-sm text-muted">{d.home.liveNote}</span>
        </div>

        <InkMap points={points} lang={lang} label={d.home.modeLive}
          t={{ zoomIn: d.home.zoomIn, zoomOut: d.home.zoomOut, zoomReset: d.home.zoomReset }}
          onPointClick={(id) => setSelected(id)} />

        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-muted">
            <li className="flex items-center gap-2"><span className="w-3.5 h-3.5 rounded-full bg-cobalt border-2 border-white shadow" />{d.home.legendFresh}</li>
            <li className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-mist border-2 border-white shadow" />{d.home.legendWeek}</li>
          </ul>

        {sel && (
          <div className="flex flex-wrap items-center gap-4 bg-white border border-line rounded-[18px] p-3">
            <Avatar initials={sel.card.initials} tint={sel.card.tint} src={sel.card.avatar} />
            <div className="min-w-0 flex-1">
              <p className="font-semibold leading-snug">{sel.card.title}</p>
              <p className="text-[13px] text-muted">{sel.card.creatorName} · {sel.placeName} · <Ago iso={sel.card.publishedAt} t={labels} /></p>
            </div>
            <Link href={sel.card.href} className="h-11 px-5 inline-flex items-center rounded-full bg-cobalt text-white font-semibold no-underline hover:bg-cobalt-dark hover:text-white">{d.home.watchRoute}</Link>
          </div>
        )}
      </section>

      <section className="flex flex-col gap-4" aria-labelledby="new-title">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="new-title" className="font-serif text-3xl">{d.home.justUploaded}</h2>
            <p className="text-muted">{d.home.justUploadedSub}</p>
          </div>
        </div>
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {newest.map((v) => (
            <VideoCard key={v.id} v={v} d={d}
              badge={<span className="absolute right-2.5 top-2.5 bg-white/95 text-ink text-xs font-semibold px-2 py-1 rounded-md"><Ago iso={v.publishedAt} t={labels} /></span>}
              action={recent.some((r) => r.card.id === v.id)
                ? <button type="button" onClick={() => showOnMap(v.id)} className="shrink-0 text-[13px] font-semibold text-cobalt hover:underline">{d.home.showOnMap}</button>
                : undefined} />
          ))}
        </div>
      </section>
    </>
  );
}
