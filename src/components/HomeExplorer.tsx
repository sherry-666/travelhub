'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useNow } from '@/lib/useNow';
import { agoLabels, fmt, type Dict } from '@/lib/i18n';
import type { VideoCardData } from '@/lib/view';
import type { Locale } from '@/lib/types';
import { InkMap } from './InkMap';
import { Ago } from './Ago';
import { Avatar, VideoCover } from './VideoCard';
import styles from './InkHero.module.css';

export type PinCity = { name: string; zh: string; href: string; photo?: string };
/** A recent video on the map: pinned on the city where most of its places are (cities[0]). */
export type RecentPin = { card: VideoCardData; lng: number; lat: number; cities: PinCity[] };

const DAY = 86400_000;

export function HomeExplorer({ d, lang, recent }: { d: Dict; lang: Locale; recent: RecentPin[] }) {
  const now = useNow();
  const pins = now == null ? recent : recent.filter(({ card }) => {
    const age = now - Date.parse(card.publishedAt);
    return age >= -60_000 && age < 30 * DAY;
  });
  const t = d.home;
  const [selected, setSelected] = useState<string>();
  const [playing, setPlaying] = useState(false);
  const hero = useRef<HTMLElement>(null);
  const hovered = useRef(false);
  const index = Math.max(0, pins.findIndex(({ card }) => card.id === selected));
  const pin = pins[index];
  const next = (pins[index + 1] ?? pins[0])?.card.id;

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setPlaying(!motion.matches);
    update();
    motion.addEventListener('change', update);
    return () => motion.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (!playing || pins.length < 2 || !hero.current) return;
    let visible = false;
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
    observer.observe(hero.current);
    const timer = setInterval(() => {
      if (visible && !document.hidden && !hovered.current) setSelected(next);
    }, 8000);
    return () => { clearInterval(timer); observer.disconnect(); };
  }, [next, playing, pins.length]);

  function choose(id: string) {
    setPlaying(false);
    setSelected(id);
  }

  // Repeated taps on a city cycle through its videos, even when pins coincide.
  function choosePoint(id: string) {
    if (id === pin.card.id && pin.cities[0]) {
      const sameCity = pins.filter((item) => item.cities[0]?.href === pin.cities[0]?.href);
      const current = sameCity.indexOf(pin);
      choose(sameCity[(current + 1) % sameCity.length].card.id);
    } else {
      choose(id);
    }
  }

  const points = pins.map(({ card, cities, lng, lat }, i) => ({
    id: card.id, lng, lat, ariaLabel: [card.creatorName, ...cities.map((c) => c.name)].join(' · '),
    active: index === i, color: index === i ? '#BD402B' : '#214E93',
    size: index === i ? 17 : 11, pulse: index === i, period: 4,
  }));

  return (
    <section ref={hero} className={styles.hero} aria-labelledby="trips-title">
      <div className={styles.heading}>
        <h1 id="trips-title" className={styles.title}>{t.modeLive}<span lang="zh" aria-hidden="true">足迹</span></h1>
        <p className="mt-2 text-sm sm:text-base text-ink">{t.liveSub}</p>
        <p className="mt-0.5 text-sm sm:text-base text-muted">{t.liveNote}</p>
      </div>
      <div className={styles.map} onPointerDownCapture={() => setPlaying(false)} onFocus={() => setPlaying(false)}>
        <InkMap plain points={points} lang={lang} label={t.modeLive} t={t} onPointClick={choosePoint}
          activeLabel={pin && (
            <div className={styles.pinLabel}>
              <Avatar src={pin.card.avatar} initials={pin.card.initials} tint={pin.card.tint} size={34} />
              <div className="min-w-0">
                <p className="truncate font-bold">{pin.cities[0]?.name}</p>
                <p className="truncate text-muted text-[.88em]">{pin.card.creatorName}</p>
              </div>
            </div>
          )} />
      </div>
      <div className={styles.story}>
        {pin ? (
          <div aria-live={playing ? 'off' : 'polite'} onFocus={() => setPlaying(false)}
            onPointerEnter={(e) => { hovered.current = e.pointerType === 'mouse'; }}
            onPointerLeave={() => { hovered.current = false; }}>
            <Story pin={pin} d={d} />
          </div>
        ) : <p className="text-muted">{t.noneThisWeek}</p>}
        {pins.length > 1 && (
          <div className={styles.controls}>
            <button type="button" aria-label={t.prevVideo} onClick={() => choose(pins[(index + pins.length - 1) % pins.length].card.id)}>←</button>
            <span className="text-xs tabular-nums">{index + 1} / {pins.length}</span>
            <button type="button" aria-label={t.nextVideo} onClick={() => choose(next)}>→</button>
            <button type="button" aria-label={playing ? t.pause : t.resume} onClick={() => setPlaying(!playing)}>
              <svg viewBox="0 0 16 16" width="14" height="14" className="mx-auto fill-current" aria-hidden="true">
                <path d={playing ? 'M3 2h4v12H3zM9 2h4v12H9z' : 'M3 1l11 7-11 7z'} />
              </svg>
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

function Story({ pin, d }: { pin: RecentPin; d: Dict }) {
  const { card, cities } = pin;
  const city = cities[0];
  const others = cities.slice(1);
  const places = card.placeCount === 1 ? d.home.placeFeatured : fmt(d.home.placesFeatured, { n: card.placeCount });
  return (
    <>
      <Link href={card.href} className={styles.cover} aria-label={card.title}>
        <VideoCover v={card} photo={city?.photo} />
        <span className={styles.watch}><span className={styles.play} /><span>{d.home.watchRoute}</span></span>
      </Link>
      <div className={styles.byline}>
        <Link href={card.creatorHref} className="flex gap-2 items-center font-semibold min-w-0 hover:underline">
          <Avatar src={card.avatar} initials={card.initials} tint={card.tint} size={30} />
          <span>{card.creatorName}</span>
        </Link>
        <Ago iso={card.publishedAt} t={agoLabels(d)} />
      </div>
      <h2 className={styles.name}>
        <Link href={city.href} className="text-ink hover:underline">{city.name}</Link><span lang="zh">{city.zh}</span>
      </h2>
      <p className="text-muted text-sm mt-1">
        {places}{others.length > 0 && <> · {fmt(d.creator.cityCount, { n: cities.length })}</>}
      </p>
      {others.length > 0 && (
        <p className="text-muted text-sm line-clamp-1">
          {others.slice(0, 3).map((c, i) => <span key={c.href}>{i > 0 && ' · '}<Link href={c.href} className="text-muted hover:underline">{c.name}</Link></span>)}
          {others.length > 3 && ` +${others.length - 3}`}
        </p>
      )}
      <Link href={card.href} className="mt-2 text-sm font-semibold leading-snug text-ink hover:underline line-clamp-2">{card.title}</Link>
    </>
  );
}
