'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { agoLabels, fmt, type Dict } from '@/lib/i18n';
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

function RouteIcon() {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="5" cy="15" r="2" /><circle cx="15" cy="5" r="2" />
      <path d="M7 15h5.5a2.5 2.5 0 0 0 0-5h-5a2.5 2.5 0 0 1 0-5H13" />
    </svg>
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

        <div className={styles.foot}>
          <span className={styles.meta}><RouteIcon />{fmt(d.common.stops, { n: v.stopCount })}</span>
          <span className={styles.meta} title={langLabel}>
            <LanguageIcon /><span className="sr-only">{langLabel}</span><span aria-hidden="true">{langName}</span>
          </span>
          <Link href={`${v.href}#route-h`} className={styles.route} aria-label={`${d.home.viewRoute}: ${v.title}`}>
            {d.home.viewRoute}<span aria-hidden="true"> →</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
