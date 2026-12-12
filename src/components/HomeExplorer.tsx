'use client';
import { useMemo, useRef, useState } from 'react';
import { useNow } from '@/lib/useNow';
import Link from 'next/link';
import { MapView, type MapLine, type MapPoint } from './MapView';
import { VideoCard, Avatar } from './VideoCard';
import { Ago } from './Ago';
import { agoLabels, fmt, type Dict } from '@/lib/i18n';
import type { VideoCardData } from '@/lib/view';

export type RecentPin = { card: VideoCardData; lng: number; lat: number; placeName: string };
export type ActiveTrip = { id: string; name: string; color: string; creatorName: string; coords: [number, number][] };
export type CityPin = { id: string; name: string; zh: string; lng: number; lat: number; href: string; tagline: string; sights: number; routes: number };

const DAY = 86400_000;

export function HomeExplorer({ d, recent, newest, trips, cities }: {
  d: Dict; recent: RecentPin[]; newest: VideoCardData[]; trips: ActiveTrip[]; cities: CityPin[];
}) {
  const [mode, setMode] = useState<'live' | 'guides'>('live');
  const [selected, setSelected] = useState<string | null>(null);
  const now = useNow();
  const mapRef = useRef<HTMLDivElement>(null);
  const labels = agoLabels(d);

  const weekPins = useMemo(
    () => recent.filter((r) => now == null || now - Date.parse(r.card.publishedAt) <= 7 * DAY),
    [recent, now],
  );
  const sel = recent.find((r) => r.card.id === selected) ?? null;
  const selCity = cities.find((c) => c.id === selected) ?? null;

  const points: MapPoint[] = useMemo(() => {
    if (mode === 'guides') {
      return cities.map((c) => ({
        id: c.id, lng: c.lng, lat: c.lat, ariaLabel: c.name, label: c.name, size: 20,
        color: c.id === selected ? '#163A7D' : '#1F4FA8', active: c.id === selected,
      }));
    }
    return weekPins.map((r) => {
      const fresh = now != null && now - Date.parse(r.card.publishedAt) < DAY;
      return {
        id: r.card.id, lng: r.lng, lat: r.lat, ariaLabel: `${r.card.title}, ${r.card.creatorName}`,
        color: fresh ? '#1F4FA8' : '#8FB3E6', size: fresh ? 18 : 14, pulse: fresh,
        active: r.card.id === selected, tag: r.card.creatorName,
      };
    });
  }, [mode, cities, weekPins, selected, now]);

  const lines: MapLine[] = useMemo(
    () => (mode === 'live' ? trips.map((t) => ({ id: t.id, coords: t.coords, color: t.color, width: 3, dashed: true, opacity: 0.9 })) : []),
    [mode, trips],
  );

  function showOnMap(id: string) {
    setMode('live');
    setSelected(id);
    mapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  return (
    <>
      <section ref={mapRef} className="bg-white border border-line rounded-[28px] p-4 sm:p-5 flex flex-col gap-4" aria-labelledby="map-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="tablist" aria-label={d.home.modeLive} className="inline-flex bg-line-soft rounded-full p-1">
            {(['live', 'guides'] as const).map((m) => (
              <button key={m} role="tab" aria-selected={mode === m} type="button"
                onClick={() => { setMode(m); setSelected(null); }}
                className={`h-10 px-4 rounded-full text-sm font-semibold ${mode === m ? 'bg-cobalt text-white' : 'text-ink'}`}>
                {m === 'live' ? d.home.modeLive : d.home.modeGuides}
              </button>
            ))}
          </div>
          <span id="map-title" className="text-sm text-muted">{mode === 'live' ? d.home.liveNote : d.home.guidesNote}</span>
        </div>

        <MapView points={points} lines={lines} center={[110, 33]} zoom={3.4} label={mode === 'live' ? d.home.modeLive : d.home.modeGuides}
          onPointClick={(id) => setSelected(id)} className="h-[380px] sm:h-[460px]" />

        {mode === 'live' && (
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-muted">
            <li className="flex items-center gap-2"><span className="w-3.5 h-3.5 rounded-full bg-cobalt border-2 border-white shadow" />{d.home.legendFresh}</li>
            <li className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-mist border-2 border-white shadow" />{d.home.legendWeek}</li>
            <li className="flex items-center gap-2"><svg width="28" height="6" aria-hidden="true"><line x1="1" y1="3" x2="27" y2="3" stroke="#1F4FA8" strokeWidth="3" strokeDasharray="2 5" strokeLinecap="round" /></svg>{d.home.legendTrip}</li>
            {trips.map((t) => (
              <li key={t.id} className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full" style={{ background: t.color }} />{t.creatorName}: {t.name}</li>
            ))}
          </ul>
        )}

        {sel && (
          <div className="flex flex-wrap items-center gap-4 bg-ground border border-line rounded-[18px] p-3">
            <Avatar initials={sel.card.initials} tint={sel.card.tint} />
            <div className="min-w-0 flex-1">
              <p className="font-semibold leading-snug">{sel.card.title}</p>
              <p className="text-[13px] text-muted">{sel.card.creatorName} · {sel.placeName} · <Ago iso={sel.card.publishedAt} t={labels} /></p>
            </div>
            <Link href={sel.card.href} className="h-11 px-5 inline-flex items-center rounded-full bg-cobalt text-white font-semibold no-underline hover:bg-cobalt-dark hover:text-white">{d.home.watchRoute}</Link>
          </div>
        )}
        {selCity && (
          <div className="flex flex-wrap items-center gap-4 bg-ground border border-line rounded-[18px] p-3">
            <span className="w-11 h-11 rounded-xl bg-cobalt text-white font-hanzi text-xl flex items-center justify-center" aria-hidden="true">{selCity.zh.slice(0, 1)}</span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{selCity.name} <span className="font-hanzi text-muted">{selCity.zh}</span></p>
              <p className="text-[13px] text-muted">{selCity.tagline} · {fmt(d.common.sights, { n: selCity.sights })} · {fmt(d.common.videos, { n: selCity.routes })}</p>
            </div>
            <Link href={selCity.href} className="h-11 px-5 inline-flex items-center rounded-full bg-cobalt text-white font-semibold no-underline hover:bg-cobalt-dark hover:text-white">{d.home.openGuide}</Link>
          </div>
        )}
      </section>

      <section className="flex flex-col gap-4" aria-labelledby="new-title">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="new-title" className="font-serif text-3xl">{d.home.justUploaded}</h2>
            <p className="text-muted">{d.home.justUploadedSub}</p>
          </div>
          <Link href={newest[0]?.href.replace(/\/video\/.*/, '/routes') ?? '#'} className="font-semibold">{d.home.seeAll} →</Link>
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
