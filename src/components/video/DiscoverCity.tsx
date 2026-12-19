'use client';
import { useState, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { Zhi_Mang_Xing } from 'next/font/google';
import { fmt, type Dict } from '@/lib/i18n';
import { fill } from '@/lib/i18nAccount';
import { RED, stampFor, stampSVG } from '@/lib/stamps';
import { fpOf } from '@/lib/trip';
import { Avatar } from '../VideoCard';
import { useAccount } from '../account/AccountProvider';
import { cityItem } from '../account/items';
import styles from './DiscoverCity.module.css';

// The same brush lettering as the city tags under the title and the home Recent videos cards.
const brush = Zhi_Mang_Xing({ variable: '--font-card-zh', weight: '400', preload: false });

/** One city of the video, built on the server from the same data and counts as the city page. */
export type DiscoverCityData = {
  id: string; zh: string; name: string; seal: string; href: string; videosHref: string;
  tagline: string;
  /** The city's own ink illustration, or the shared fallback scene. */
  scene: string;
  /** Empty when the city has no value: the fact is then hidden, never guessed. */
  bestTime: string; days: string;
  creators: number; videos: number;
  /** Up to four creators, the most recent to film here first. */
  faces: { id: string; name: string; initials: string; tint: string; avatar?: string; href: string }[];
};

/**
 * "Discover more of {city}" below the video's places. One postcard at a time; a video with several
 * cities gets tabs to switch between them (no carousel, no scrolling, the player is never touched).
 * Every card sits in the same grid cell, so switching never changes the section's height.
 */
export function DiscoverCity({ d, cities }: { d: Dict; cities: DiscoverCityData[] }) {
  const [i, setI] = useState(0);
  if (!cities.length) return null;
  const multi = cities.length > 1;
  const heading = multi ? d.video.discoverMany : fmt(d.video.discoverOne, { city: cities[0].name });

  const keys = (e: KeyboardEvent<HTMLButtonElement>) => {
    const n = cities.length;
    const next = e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowLeft' ? (i - 1 + n) % n
      : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
    if (next < 0) return;
    e.preventDefault();
    setI(next);
    document.getElementById(`dc-tab-${cities[next].id}`)?.focus({ preventScroll: true });
  };

  return (
    <section className={`${brush.variable} ${styles.discover}`} aria-labelledby="discover-h">
      <h2 id="discover-h" className={styles.heading}>{heading}</h2>
      {multi && (
        <div role="tablist" aria-label={d.video.chooseCity} className={styles.tabs}>
          {cities.map((c, k) => (
            <button key={c.id} id={`dc-tab-${c.id}`} type="button" role="tab" aria-selected={k === i}
              aria-controls={`dc-card-${c.id}`} tabIndex={k === i ? 0 : -1}
              onClick={() => setI(k)} onKeyDown={keys} className={styles.tab}>
              <span lang="zh" className={styles.tabZh} aria-hidden="true">{c.zh}</span>
              <span>{c.name}</span>
            </button>
          ))}
        </div>
      )}
      <div className={styles.stack}>
        {cities.map((c, k) => (
          <CityCard key={c.id} c={c} d={d} shown={k === i} multi={multi} />
        ))}
      </div>
    </section>
  );
}

function CityCard({ c, d, shown, multi }: { c: DiscoverCityData; d: Dict; shown: boolean; multi: boolean }) {
  const { t, state, saved, toggle } = useAccount();
  // Only a city the user marked Been there shows its stamp: watching or saving never unlocks it.
  const been = fpOf(state, c.id)?.status === 'been';
  const bookmarked = saved('city', c.id);
  const saveLabel = fill(bookmarked ? t.removeX : t.saveX, { x: c.name });
  const stamp = been ? stampSVG({ ...stampFor({ id: c.id, zh: c.zh, en: c.name, seal: c.seal }), color: RED }, { uid: `discover-${c.id}` }) : '';

  return (
    <article id={`dc-card-${c.id}`} role={multi ? 'tabpanel' : undefined} aria-labelledby={multi ? `dc-tab-${c.id}` : undefined}
      className={`${styles.card}${shown ? ` ${styles.shown}` : ''}`} aria-hidden={!shown} inert={!shown}>
      <div className={styles.art}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={c.scene} alt="" loading="lazy" decoding="async" className={styles.artImg} />
        {been && (
          <div className={styles.stamp} role="img" aria-label={fmt(d.video.stampEarned, { city: c.name })}
            dangerouslySetInnerHTML={{ __html: stamp }} />
        )}
      </div>

      <button type="button" className={styles.bookmark} aria-pressed={bookmarked} aria-label={saveLabel} title={saveLabel}
        onClick={() => void toggle(cityItem(c.id))}>
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-5-7 5V4a1 1 0 0 1 1-1Z" fill={bookmarked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      </button>

      <div className={styles.info}>
        <h3 className={styles.title}>
          <Link href={c.href} className={styles.titleLink}>
            <span lang="zh" className={styles.titleZh} aria-hidden="true">{c.zh}</span>
            <span className={styles.titleEn}>{c.name}</span>
          </Link>
        </h3>
        {c.tagline && <p className={styles.tagline}>{c.tagline}</p>}

        {c.videos > 0 && (
          <div className={styles.people}>
            {c.faces.length > 0 && (
              <span className={styles.faces}>
                {c.faces.map((f) => (
                  <Link key={f.id} href={f.href} className={styles.face} title={f.name} aria-label={f.name}>
                    <Avatar src={f.avatar} initials={f.initials} tint={f.tint} size={28} />
                  </Link>
                ))}
              </span>
            )}
            <span className={styles.counts}>
              {c.creators === 1 ? d.video.oneCreator : fmt(d.video.nCreators, { n: c.creators })}
              <span aria-hidden="true"> · </span>
              <Link href={c.videosHref} className={styles.videosLink} aria-label={fmt(d.video.videosOfCity, { city: c.name })}>
                {c.videos === 1 ? d.video.oneVideo : fmt(d.video.nVideos, { n: c.videos })}
              </Link>
            </span>
          </div>
        )}

        {(c.bestTime || c.days) && (
          <dl className={styles.facts}>
            {c.bestTime && (
              <div>
                <dt>
                  <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M7 3v4m10-4v4M3 10h18M8 14h.5m3.5 0h.5m3.5 0h.5M8 17h.5m3.5 0h.5" /></svg>
                  {d.common.bestTime}
                </dt>
                {/* "Mar–May · Oct–Nov": keep each short range on one line; longer advice wraps normally. */}
                <dd>{c.bestTime.includes(' · ') ? c.bestTime.split(' · ').map((part, k) => (
                  <span key={k}>{k > 0 && ' · '}<span className={styles.nowrap}>{part}</span></span>
                )) : c.bestTime}</dd>
              </div>
            )}
            {c.days && (
              <div>
                <dt>
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 19v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5M2 17h20M4 12V6a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v6M7 12V9h4v3m2 0V9h4v3" /></svg>
                  {d.common.days}
                </dt>
                <dd>{c.days}</dd>
              </div>
            )}
          </dl>
        )}

        <Link href={c.href} className={styles.cta}>
          {fmt(d.video.exploreCity, { city: c.name })}
          <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={styles.ctaArrow}>
            <path d="M4 10h11M11 5.5 15.5 10 11 14.5" />
          </svg>
        </Link>
      </div>
    </article>
  );
}
