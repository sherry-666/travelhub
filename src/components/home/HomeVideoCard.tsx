'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { agoLabels, fmt, placesLabel, type Dict } from '@/lib/i18n';
import type { VideoCardData } from '@/lib/view';
import { Ago } from '../Ago';
import { Avatar } from '../VideoCard';
import { Heart } from '../account/Heart';
import { videoItem } from '../account/items';
import styles from './HomeRecentVideos.module.css';

export type HomeVideo = VideoCardData & {
  cities: { id: string; zh: string; name: string; href: string }[];
  /** City ink illustration, used only when no YouTube thumbnail loads. */
  fallback: string;
  /** One or two of the video's most representative places (real POIs), best first. */
  featured: { id: string; name: string; href: string }[];
};

// Best first. maxresdefault is 16:9; the others are padded to 4:3 with black bars, which the
// 16:9 frame trims off (object-fit: cover), so no picture content is cut. mqdefault is 16:9.
const SIZES = ['maxresdefault', 'sddefault', 'hqdefault', 'mqdefault'];

/** YouTube serves a 120×90 grey placeholder (sometimes with status 200) for sizes it doesn't have. */
const isPlaceholder = (img: HTMLImageElement) => img.naturalWidth > 0 && img.naturalWidth <= 120;

function Thumbnail({ v }: { v: HomeVideo }) {
  const [step, setStep] = useState(0);
  const img = useRef<HTMLImageElement>(null);
  const sources = [
    ...(v.youtubeVideoId ? SIZES.map((s) => `https://i.ytimg.com/vi/${encodeURIComponent(v.youtubeVideoId!)}/${s}.jpg`) : []),
    v.fallback,
  ];
  const src = sources[Math.min(step, sources.length - 1)];
  const isFallback = step >= sources.length - 1;
  const next = () => setStep((s) => Math.min(s + 1, sources.length - 1));

  // An image that failed or loaded before hydration fires no event we can hear: check it once.
  useEffect(() => {
    const el = img.current;
    if (el?.complete && (el.naturalWidth === 0 || isPlaceholder(el))) next();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img ref={img} key={src} src={src} alt="" width={1280} height={720} loading="lazy" decoding="async"
      className={`${styles.thumbImg}${isFallback ? ` ${styles.thumbInk}` : ''}`}
      onLoad={(e) => { if (!isFallback && isPlaceholder(e.currentTarget)) next(); }}
      onError={() => { if (!isFallback) next(); }} />
  );
}

/** Video length as YouTube writes it: 9:05, 34:56 or 1:08:38. */
function duration(sec: number) {
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  const ss = String(s).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

function PinIcon({ size = 16 }: { size?: number }) {
  return (
    <svg viewBox="0 0 20 20" width={size} height={size} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 18s-5.5-4.9-5.5-9.5a5.5 5.5 0 0 1 11 0C15.5 13.1 10 18 10 18z" /><circle cx="10" cy="8.5" r="2" />
    </svg>
  );
}

/** "Hongyadong · Liziba Station · +5": at most two place names, the rest as +N. Phones show one name. */
function FeaturedPlaces({ v, d }: { v: HomeVideo; d: Dict }) {
  const shown = v.featured;
  if (!shown.length) return null;
  const placesHref = `${v.href}#places-h`;
  const moreWide = v.placeCount - shown.length;
  const moreNarrow = v.placeCount - 1;
  const more = (n: number, className: string) => n > 0 && (
    <Link href={placesHref} className={`${styles.placeMore} ${className}`} aria-label={n === 1 ? d.home.morePlace : fmt(d.home.morePlaces, { n })}>+{n}</Link>
  );
  return (
    <p className={styles.places}>
      <PinIcon size={15} />
      <span className="sr-only">{d.home.featuredPlaces}: </span>
      {shown.map((p, i) => (
        <span key={p.id} className={`${styles.placeItem}${i > 0 ? ` ${styles.wideOnly}` : ''}`}>
          {i > 0 && <span className={styles.placeDot} aria-hidden="true">·</span>}
          <Link href={p.href} className={styles.place}>{p.name}</Link>
        </span>
      ))}
      {shown.length > 1 ? <>{more(moreWide, styles.wideOnly)}{more(moreNarrow, styles.narrowOnly)}</> : more(moreWide, '')}
    </p>
  );
}

function LanguageIcon() {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="10" cy="10" r="7.5" /><path d="M2.5 10h15M10 2.5c2.2 2.1 3.2 4.6 3.2 7.5s-1 5.4-3.2 7.5c-2.2-2.1-3.2-4.6-3.2-7.5s1-5.4 3.2-7.5z" />
    </svg>
  );
}

export function HomeVideoCard({ v, d }: { v: HomeVideo; d: Dict }) {
  const shown = v.cities.slice(0, 2);
  const more = v.cities.length - shown.length;
  const langName = d.videoLang[v.lang] ?? v.lang.toUpperCase();
  const langLabel = fmt(d.videoLangLabel, { lang: langName });
  return (
    <article className={styles.card}>
      <Link href={v.href} className={styles.thumb} aria-hidden="true" tabIndex={-1}>
        <Thumbnail v={v} />
        <span className={styles.duration}>{duration(v.durationSec)}</span>
      </Link>
      {v.creatorId && (
        <Heart item={videoItem(v.id, v.cityId, v.creatorId)} label={v.title} onImage small style={{ top: 6, right: 6 }} />
      )}

      <div className={styles.body}>
        {shown.length > 0 && (
          <p className={styles.cities} data-count={shown.length}>
            {shown.map((c, i) => (
              <span key={c.id} className={styles.cityItem}>
                {i > 0 && <span className={styles.cityDot} aria-hidden="true">·</span>}
                <Link href={c.href} className={styles.city}>
                  <span lang="zh" className={styles.zh} aria-hidden="true">{c.zh}</span>
                  <span className={styles.en}>{c.name}</span>
                </Link>
              </span>
            ))}
            {more > 0 && (
              <span className={styles.more} title={fmt(d.home.moreCities, { n: more })}>
                <span aria-hidden="true">+{more}</span>
                <span className="sr-only">{fmt(d.home.moreCities, { n: more })}</span>
              </span>
            )}
          </p>
        )}

        <h3 className={styles.videoTitle}>
          <Link href={v.href} className={styles.titleLink}>{v.title}</Link>
        </h3>

        <div className={styles.creatorRow}>
          <Link href={v.creatorHref} className={styles.creator}>
            <Avatar src={v.avatar} initials={v.initials} tint={v.tint} size={28} />
            <span className="truncate">{v.creatorName}</span>
          </Link>
          <span className={styles.ago}><Ago iso={v.publishedAt} t={agoLabels(d)} /></span>
        </div>

        <FeaturedPlaces v={v} d={d} />

        <div className={styles.foot}>
          <span className={styles.meta}><PinIcon />{placesLabel(d, v.placeCount)}</span>
          <span className={styles.meta} title={langLabel}>
            <LanguageIcon /><span className="sr-only">{langLabel}</span><span aria-hidden="true">{langName}</span>
          </span>
          <Link href={`${v.href}#places-h`} className={styles.route} aria-label={`${d.home.viewRoute}: ${v.title}`}>
            <span className={styles.longLabel}>{d.home.viewRoute}</span>
            <span className={styles.shortLabel} aria-hidden="true">{d.home.exploreShort}</span>
            <span aria-hidden="true"> →</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
