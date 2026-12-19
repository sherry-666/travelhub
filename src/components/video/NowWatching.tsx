'use client';
import Link from 'next/link';
import { fmt, hms, type Dict } from '@/lib/i18n';
import { Heart } from '../account/Heart';
import { placeItem } from '../account/items';
import { ArrowLeft, ArrowRight, PinIcon, PlayIcon } from './icons';
import type { VideoClip, VideoPlace } from './types';
import styles from './VideoPage.module.css';

/**
 * The place on screen now, following the player's time. Stops only carry a start time, so each
 * one works as a chapter marker. Before the first marker (or with no times at all) the card says
 * "Featured place" and never claims that place is on screen.
 */
export function NowWatching({ d, places, clips, clipIndex, onSeek }: {
  d: Dict; places: VideoPlace[]; clips: VideoClip[]; clipIndex: number; onSeek: (sec: number) => void;
}) {
  const clip = clipIndex >= 0 ? clips[clipIndex] : undefined;
  const p = (clip ? places.find((x) => x.poiId === clip.poiId) : undefined) ?? places.find((x) => x.times.length) ?? places[0];
  if (!p) return null;
  const n = places.indexOf(p) + 1;
  const live = !!clip;
  const thumb = p.photo ?? p.art;
  const nextSec = clips[clipIndex + 1]?.sec;
  const prevSec = clipIndex > 0 ? clips[clipIndex - 1].sec : undefined;
  return (
    <section className={styles.now} aria-label={live ? d.video.nowWatching : d.video.featuredPlace}>
      <div className="flex items-center justify-between gap-3">
        <p className={styles.nowLabel}>{live && <span className={styles.nowDot} aria-hidden="true" />}{live ? d.video.nowWatching : d.video.featuredPlace}</p>
        {places.length > 1 && (
          <p className="text-[13px] text-muted-2 tabular-nums" aria-label={fmt(d.video.placeOfLabel, { n, total: places.length })}>{n} / {places.length}</p>
        )}
      </div>
      {/* key: the new place fades in (200 ms); sizes are fixed so the page never moves. */}
      <div key={p.poiId} className={`${styles.nowBody} ${styles.fade}`} aria-live="polite">
        <Link href={p.sightHref} tabIndex={-1} aria-hidden="true" className={styles.nowThumb}>
          {thumb
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={thumb.src} alt="" width={96} height={96} decoding="async" />
            : <span className={styles.nowThumbEmpty}><PinIcon size={26} /></span>}
        </Link>
        <div className="min-w-0 flex-1">
          {p.zh && <p lang="zh" className={styles.zhNow}>{p.zh}</p>}
          <p className="font-serif text-[19px] leading-tight truncate"><Link href={p.sightHref} className="text-ink no-underline hover:underline">{p.name}</Link></p>
          <p className="text-[13px] text-muted-2 truncate mt-0.5">{[p.cityName, p.typeLabel].filter(Boolean).join(' · ')}</p>
          <p className="mt-1.5 flex items-center gap-3">
            <Link href={p.sightHref} className={styles.exploreSm}>{d.video.explorePlace}<ArrowRight size={14} /></Link>
            {!live && p.times[0] != null && (
              <button type="button" onClick={() => onSeek(p.times[0])} className={styles.timePill}
                aria-label={`${fmt(d.video.play, { t: hms(p.times[0]) })}: ${p.name}`}><PlayIcon />{hms(p.times[0])}</button>
            )}
          </p>
        </div>
        <Heart item={placeItem(p.poiId, p.cityId)} label={p.name} small className="-mt-1 -mr-2 self-start" />
      </div>
      {clips.length > 1 && (
        <div className={styles.nowNav}>
          <button type="button" disabled={prevSec == null} onClick={() => prevSec != null && onSeek(prevSec)} className={styles.clipBtn}>
            <ArrowLeft size={15} />{d.video.prevClip}
          </button>
          <button type="button" disabled={nextSec == null} onClick={() => nextSec != null && onSeek(nextSec)} className={styles.clipBtn}>
            {d.video.nextClip}<ArrowRight size={15} />
          </button>
        </div>
      )}
    </section>
  );
}
