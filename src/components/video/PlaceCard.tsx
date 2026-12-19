'use client';
import Link from 'next/link';
import { fmt, hms, type Dict } from '@/lib/i18n';
import { Heart } from '../account/Heart';
import { placeItem } from '../account/items';
import { Avatar } from '../VideoCard';
import { ArrowRight, PinIcon, PlayIcon } from './icons';
import type { VideoPlace } from './types';
import styles from './VideoPage.module.css';

/** A time in the video. Only controls the player: it never opens a page. */
export function TimeButton({ sec, label, onSeek, variant = 'pill' }: {
  sec: number; label: string; onSeek: (sec: number) => void; variant?: 'pill' | 'image';
}) {
  return (
    <button type="button" onClick={() => onSeek(sec)} aria-label={`${label}`}
      className={variant === 'image' ? styles.timeOnImage : styles.timePill}>
      <PlayIcon />{hms(sec)}
    </button>
  );
}

/** Up to three overlapping creator faces and the real number of creators who featured the place. */
export function CreatorFaces({ creators, d }: { creators: VideoPlace['creators']; d: Dict }) {
  if (creators.count < 2) return null;
  const names = creators.faces.map((f) => f.name).join(', ');
  return (
    <p className="flex items-center gap-2 text-[13px] text-muted">
      <span className="flex -space-x-2" title={names}>
        {creators.faces.map((f) => (
          <span key={f.id} className="rounded-full ring-2 ring-white"><Avatar initials={f.initials} tint={f.tint} src={f.avatar} size={24} /></span>
        ))}
      </span>
      {fmt(d.video.creatorsVisited, { n: creators.count })}
    </p>
  );
}

/** A place in this video: a real photo (or the city's labelled illustration, or no image), names, times and a short note. */
export function PlaceCard({ p, d, active, playing, onSeek }: {
  p: VideoPlace; d: Dict; active: boolean; playing: boolean; onSeek: (sec: number) => void;
}) {
  const play = (t: number) => `${fmt(d.video.play, { t: hms(t) })}: ${p.name}`;
  const [first, ...more] = p.times;
  const visual = p.photo ?? p.art;
  return (
    <li className={`${styles.card}${active ? ` ${styles.cardOn}` : ''}`} aria-current={active ? 'true' : undefined}>
      {visual ? (
        <div className={styles.media}>
          <Link href={p.sightHref} tabIndex={-1} aria-hidden="true" className={styles.mediaLink}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={visual.src} alt="" loading="lazy" decoding="async" width={960} height={540}
              className={`${styles.mediaImg}${p.photo ? '' : ` ${styles.mediaArt}`}`} />
            <span className={styles.shade} />
            {p.zh && <span lang="zh" className={`${styles.zhOnImage}${p.zh.length > 6 ? ` ${styles.zhLong}` : ''}`}>{p.zh}</span>}
          </Link>
          {!p.photo && <span className={styles.artTag}>{d.video.cityArt} · {p.cityName}</span>}
          {active && playing && <span className={styles.playingTag}>{d.video.playing}</span>}
          <Heart item={placeItem(p.poiId, p.cityId)} label={p.name} onImage />
          {first != null && <span className={styles.timeSlot}><TimeButton sec={first} label={play(first)} onSeek={onSeek} variant="image" /></span>}
        </div>
      ) : (
        // No free photo and no city illustration to spare: a quiet header instead of an empty frame.
        <div className={styles.band}>
          <span className={styles.bandPin} aria-hidden="true"><PinIcon size={20} /></span>
          {p.zh && <span lang="zh" className={styles.zhOnBand}>{p.zh}</span>}
          {active && playing && <span className={styles.playingInline}>{d.video.playing}</span>}
          <span className="ml-auto flex items-center gap-1">
            {first != null && <TimeButton sec={first} label={play(first)} onSeek={onSeek} />}
            <Heart item={placeItem(p.poiId, p.cityId)} label={p.name} small />
          </span>
        </div>
      )}
      <div className={styles.body}>
        <h3 className="font-serif text-[22px] sm:text-[24px] leading-[1.15] wrap-anywhere">
          <Link href={p.sightHref} className="text-ink no-underline hover:underline hover:text-cobalt">{p.name}</Link>
        </h3>
        <p className="text-[13px] text-muted-2 mt-1">{[p.cityName, p.typeLabel].filter(Boolean).join(' · ')}</p>
        {p.text && <p className="text-[15px] text-muted leading-relaxed mt-2.5 line-clamp-3">{p.text}</p>}
        {more.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 mt-3" role="group" aria-label={fmt(d.video.timesSeen, { n: p.times.length })}>
            {p.times.map((t) => <TimeButton key={t} sec={t} label={play(t)} onSeek={onSeek} />)}
          </div>
        )}
        <div className="mt-3"><CreatorFaces creators={p.creators} d={d} /></div>
        <Link href={p.sightHref} className={styles.explore}>{d.video.explorePlace}<ArrowRight size={15} /></Link>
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
