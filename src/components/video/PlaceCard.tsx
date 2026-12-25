'use client';
import Link from 'next/link';
import { fmt, hms, type Dict } from '@/lib/i18n';
import { Heart } from '../account/Heart';
import { placeItem } from '../account/items';
import { ArrowRight, PinIcon, PlayIcon } from './icons';
import type { VideoPlace } from './types';
import styles from './VideoPage.module.css';

/** A time in the video. Only controls the player: it never opens a page. */
export function TimeButton({ sec, label, onSeek }: {
  sec: number; label: string; onSeek: (sec: number) => void;
}) {
  return (
    <button type="button" onClick={() => onSeek(sec)} aria-label={`${label}`}
      className={styles.timePill}>
      <PlayIcon />{hms(sec)}
    </button>
  );
}

/** A place in this video, as a compact row: a photo (or a pin when there is no real photo), names, a short note and its times. */
export function PlaceCard({ p, d, active, playing, onSeek }: {
  p: VideoPlace; d: Dict; active: boolean; playing: boolean; onSeek: (sec: number) => void;
}) {
  const play = (t: number) => `${fmt(d.video.play, { t: hms(t) })}: ${p.name}`;
  const visited = p.creators > 1 ? fmt(d.video.creatorsVisited, { n: p.creators }) : '';
  return (
    <li className={`${styles.card}${active ? ` ${styles.cardOn}` : ''}`} aria-current={active ? 'true' : undefined}>
      <Link href={p.sightHref} tabIndex={-1} aria-hidden="true" className={styles.thumb}>
        {p.photo
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={p.photo.src} alt="" loading="lazy" decoding="async" width={96} height={96} />
          : <PinIcon size={24} />}
      </Link>
      <div className={styles.body}>
        <div className="flex items-start gap-1">
          <h3 className="flex-1 min-w-0 pt-1 font-serif text-[19px] leading-[1.2] wrap-anywhere">
            <Link href={p.sightHref} className="text-ink no-underline hover:underline hover:text-cobalt">{p.name}</Link>
            {p.zh && <> <span lang="zh" className={styles.zhCard}>{p.zh}</span></>}
          </h3>
          <Heart item={placeItem(p.poiId, p.cityId)} label={p.name} small />
        </div>
        <p className="text-[13px] text-muted-2">{[p.cityName, p.typeLabel, visited].filter(Boolean).join(' · ')}</p>
        {p.text && <p className="text-[14px] text-muted leading-snug mt-1 line-clamp-2">{p.text}</p>}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mt-2">
          {p.times.map((t) => <TimeButton key={t} sec={t} label={play(t)} onSeek={onSeek} />)}
          {active && playing && <span className={styles.playingTag}>{d.video.playing}</span>}
          <Link href={p.sightHref} className={styles.exploreSm}>{d.video.explorePlace}<ArrowRight size={14} /></Link>
        </div>
        {p.photo && (
          <p className={styles.credit}>
            {d.photos.photo} {p.photo.artist}, {p.photo.licenceUrl
              ? <a href={p.photo.licenceUrl} target="_blank" rel="noopener noreferrer license">{p.photo.licence}</a>
              : p.photo.licence}, <a href={p.photo.page} target="_blank" rel="noopener noreferrer">Wikimedia Commons</a>
          </p>
        )}
      </div>
    </li>
  );
}
