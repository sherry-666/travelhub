'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { Dict } from '@/lib/i18n';
import type { Locale } from '@/lib/types';
import { InkMap } from './InkMap';
import styles from './FeaturedCities.module.css';

type FeaturedCity = {
  id: string;
  name: string;
  zh: string;
  description: string;
  lng: number;
  lat: number;
  photo?: string;
  guide: string;
  route?: string;
};

export function FeaturedCities({ cities, lang, t }: {
  cities: FeaturedCity[]; lang: Locale; t: Dict['home'];
}) {
  const [selected, setSelected] = useState('chongqing');
  const index = Math.max(0, cities.findIndex((city) => city.id === selected));
  const city = cities[index];
  if (!city) return <h1 className="font-serif text-4xl">{t.title}</h1>;

  const points = cities.map(({ id, name, lng, lat }) => ({
    id, lng, lat, label: name, ariaLabel: name, active: id === city.id,
    color: id === city.id ? '#BD402B' : '#214E93',
    size: id === city.id ? 18 : 14,
  }));
  const step = (delta: number) => setSelected(cities[(index + delta + cities.length) % cities.length].id);

  return (
    <section className={styles.hero} aria-labelledby="featured-title">
      <h1 id="featured-title" className={styles.title}>
        {t.exploreChina}<span lang="zh" aria-hidden="true">山河</span>
      </h1>
      <div className={styles.map}>
        <InkMap plain points={points} onPointClick={setSelected} label={t.modeGuides} lang={lang} t={t} />
      </div>
      <div className={styles.detail}>
        <Link href={city.guide} className={styles.photo} aria-label={city.name}>
          {city.photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={city.photo} alt="" />
          ) : <span lang="zh">{city.zh}</span>}
        </Link>
        <div className="min-w-0">
          <div aria-live="polite" aria-atomic="true">
            <h2 className={styles.name}>
              <Link href={city.guide} className="text-ink hover:underline">{city.name}</Link>
              <span lang="zh">{city.zh}</span>
            </h2>
            <p className="mt-1.5 text-[13px] sm:text-[15px] leading-snug">{city.description}</p>
            <Link className="mt-2 inline-flex items-center gap-2 text-sm font-semibold hover:underline" href={city.route ?? city.guide}>
              {city.route && <span aria-hidden="true" className={styles.play} />}
              {city.route ? t.watchRoute : t.openGuide}
            </Link>
          </div>
          {cities.length > 1 && (
            <div className={styles.controls}>
              <button type="button" aria-label={t.prevCity} onClick={() => step(-1)}>←</button>
              <span className="text-xs tabular-nums">{index + 1} / {cities.length}</span>
              <button type="button" aria-label={t.nextCity} onClick={() => step(1)}>→</button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
