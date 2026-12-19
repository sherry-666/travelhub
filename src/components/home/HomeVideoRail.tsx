'use client';
import { useEffect, useRef, useState } from 'react';
import { fmt, type Dict } from '@/lib/i18n';
import { HomeVideoCard, type HomeVideo } from './HomeVideoCard';
import styles from './HomeRecentVideos.module.css';

/**
 * Phones: one row of large cards that scrolls sideways (CSS scroll-snap), with dots and
 * previous / next buttons. From 640px wide the same list is a 2-column, then 3-column, grid.
 * Nothing moves by itself.
 */
export function HomeVideoRail({ cards, d }: { cards: HomeVideo[]; d: Dict }) {
  const rail = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const items = [...el.children] as HTMLElement[];
        if (!items.length) return;
        // The card whose left edge is closest to the rail's left edge; the last one once scrolled to the end.
        const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
        const left = el.getBoundingClientRect().left + parseFloat(getComputedStyle(el).scrollPaddingLeft || '0');
        let best = 0;
        items.forEach((item, i) => {
          if (Math.abs(item.getBoundingClientRect().left - left) < Math.abs(items[best].getBoundingClientRect().left - left)) best = i;
        });
        setActive(atEnd ? items.length - 1 : best);
      });
    };
    el.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => { cancelAnimationFrame(frame); el.removeEventListener('scroll', update); window.removeEventListener('resize', update); };
  }, []);

  function go(i: number) {
    const el = rail.current;
    const item = el?.children[Math.max(0, Math.min(cards.length - 1, i))] as HTMLElement | undefined;
    if (!el || !item) return;
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pad = parseFloat(getComputedStyle(el).scrollPaddingLeft || '0');
    el.scrollTo({ left: item.offsetLeft - el.offsetLeft - pad, behavior: smooth ? 'smooth' : 'auto' });
  }

  return (
    <>
      <ul ref={rail} className={styles.rail} aria-label={d.home.recentVideosRow}>
        {cards.map((v) => (
          <li key={v.id} className={styles.slide}><HomeVideoCard v={v} d={d} /></li>
        ))}
      </ul>
      {cards.length > 1 && (
        <div className={styles.controls}>
          <button type="button" className={styles.arrow} onClick={() => go(active - 1)} disabled={active === 0} aria-label={d.home.prevVideo}>
            <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 4.5 6.5 10l5.5 5.5" /></svg>
          </button>
          <div className={styles.dots}>
            {cards.map((v, i) => (
              <button key={v.id} type="button" className={styles.dot} onClick={() => go(i)}
                aria-label={fmt(d.home.goToVideo, { n: i + 1, total: cards.length })} aria-current={i === active ? 'true' : undefined}>
                <span />
              </button>
            ))}
          </div>
          <button type="button" className={styles.arrow} onClick={() => go(active + 1)} disabled={active === cards.length - 1} aria-label={d.home.nextVideo}>
            <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M8 4.5 13.5 10 8 15.5" /></svg>
          </button>
        </div>
      )}
    </>
  );
}
