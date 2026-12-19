'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { fmt, hms, type Dict } from '@/lib/i18n';
import { MapView, type MapPoint } from '../MapView';
import { Heart } from '../account/Heart';
import { placeItem } from '../account/items';
import { TimeButton } from './PlaceCard';
import { ArrowRight, CloseIcon, PinIcon } from './icons';
import type { VideoArea, VideoPlace } from './types';
import styles from './VideoPage.module.css';

/**
 * Map tab: one pin per place with a known spot, no lines between them (the video's order is not a
 * travel route). Places known only by city share one soft city marker, never fake pins on the centre.
 * Tapping a pin opens a small card; only its time buttons move the video.
 */
export function PlacesMap({ d, places, areas, activeId, onSeek }: {
  d: Dict; places: VideoPlace[]; areas: VideoArea[]; activeId: string | null; onSeek: (sec: number) => void;
}) {
  const [sel, setSel] = useState<string | null>(null);
  const active = places.find((p) => p.poiId === activeId);
  const exact = places.filter((p) => !p.approx);
  const approxIn = (cityId: string) => places.filter((p) => p.approx && p.cityId === cityId);

  const points: MapPoint[] = useMemo(() => [
    ...areas.map((a) => {
      const n = approxIn(a.cityId).length;
      const on = !!active?.approx && active.cityId === a.cityId;
      return { id: `area:${a.cityId}`, lng: a.lng, lat: a.lat, size: 26, color: on ? '#1F4FA8' : '#9DBBE6', active: on,
        ariaLabel: fmt(n === 1 ? d.video.areaPlace : d.video.areaPlaces, { city: a.name, n }), label: a.name };
    }),
    ...exact.map((p) => {
      const on = p.poiId === activeId;
      return { id: p.poiId, lng: p.lng, lat: p.lat, size: on ? 20 : 15, color: on ? '#1F4FA8' : '#8FB3E6', active: on, ariaLabel: p.name, tag: p.name };
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [places, areas, activeId]);

  const selArea = sel?.startsWith('area:') ? areas.find((a) => `area:${a.cityId}` === sel) : undefined;
  const selPlace = !selArea && sel ? places.find((p) => p.poiId === sel) : undefined;
  const onlyAreas = exact.length === 0;

  return (
    <div className="flex flex-col gap-2">
      {onlyAreas && <p className="text-[13px] text-muted bg-line-soft rounded-[14px] px-3 py-2">{d.video.allApprox}</p>}
      <div className="relative">
        <MapView points={points} fitKey="places" label={d.video.mapTab} onPointClick={setSel} maxFitZoom={onlyAreas ? 9 : 14}
          className={styles.mapBox} />
        {(selPlace || selArea) && (
          <div className={styles.mapCard} role="dialog" aria-label={selPlace?.name ?? selArea?.name}>
            <button type="button" onClick={() => setSel(null)} aria-label={d.video.closeInfo} className={styles.mapClose}><CloseIcon /></button>
            {selPlace && <MapPlace p={selPlace} d={d} onSeek={onSeek} />}
            {selArea && (
              <div className="flex flex-col gap-2 pr-8">
                <p className="font-semibold text-[15px]">{fmt(approxIn(selArea.cityId).length === 1 ? d.video.areaPlace : d.video.areaPlaces, { city: selArea.name, n: approxIn(selArea.cityId).length })}</p>
                <ul className="flex flex-col gap-1.5 max-h-48 overflow-y-auto">
                  {approxIn(selArea.cityId).map((p) => (
                    <li key={p.poiId} className="flex items-center gap-2">
                      <Link href={p.sightHref} className="min-w-0 flex-1 truncate text-ink font-semibold text-[14px] no-underline hover:underline">{p.name}</Link>
                      {p.times[0] != null && <TimeButton sec={p.times[0]} label={`${fmt(d.video.play, { t: hms(p.times[0]) })}: ${p.name}`} onSeek={onSeek} />}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
      <p className="text-[13px] text-muted px-1">{d.video.mapHint}</p>
    </div>
  );
}

function MapPlace({ p, d, onSeek }: { p: VideoPlace; d: Dict; onSeek: (sec: number) => void }) {
  const thumb = p.photo ?? p.art;
  return (
    <div className="flex gap-3 pr-6">
      <span className={styles.mapThumb}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {thumb ? <img src={thumb.src} alt="" width={64} height={64} /> : <span className={styles.nowThumbEmpty}><PinIcon size={20} /></span>}
      </span>
      <div className="min-w-0 flex-1">
        {p.zh && <p lang="zh" className={styles.zhMap}>{p.zh}</p>}
        <p className="font-serif text-[18px] leading-tight truncate">{p.name}</p>
        <p className="text-[12px] text-muted-2 truncate">{[p.cityName, p.typeLabel].filter(Boolean).join(' · ')}</p>
        <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
          {p.times.map((t) => <TimeButton key={t} sec={t} label={`${fmt(d.video.play, { t: hms(t) })}: ${p.name}`} onSeek={onSeek} />)}
          <Link href={p.sightHref} className={styles.exploreSm}>{d.video.explorePlace}<ArrowRight size={14} /></Link>
        </div>
      </div>
      <Heart item={placeItem(p.poiId, p.cityId)} label={p.name} small className="absolute top-1 right-10" />
    </div>
  );
}
