'use client';

import { useSyncExternalStore } from 'react';
import type { Dict } from '@/lib/i18n';
import type { Locale } from '@/lib/types';
import { FeaturedCities, type FeaturedCity } from './FeaturedCities';
import { ProvinceMap, type ProvinceCities } from './ProvinceMap';
import styles from './InkHero.module.css';

function subscribe(fn: () => void) {
  window.addEventListener('hashchange', fn);
  return () => window.removeEventListener('hashchange', fn);
}

export function ExploreMap({ cities, byProvince, lang, d }: {
  cities: FeaturedCity[]; byProvince: ProvinceCities; lang: Locale; d: Dict;
}) {
  // Keep existing #provinces links working, and let city guides open their own province.
  const hash = useSyncExternalStore(subscribe, () => location.hash, () => '');
  const [mode, province] = hash.split('/');
  const provinces = mode === '#provinces' || !cities.length;
  return (
    <section id="provinces" className={styles.hero} aria-labelledby="explore-title">
      <div className={styles.heading} id="cities">
        <h1 id="explore-title" className={styles.title}>{d.home.exploreChina}<span lang="zh" aria-hidden="true">山河</span></h1>
        <nav className={styles.switcher} aria-label={d.nav.destinations}>
          {!!cities.length && <a href="#cities" aria-current={!provinces ? 'true' : undefined}>{d.explore.tabCities}</a>}
          <a href="#provinces" aria-current={provinces ? 'true' : undefined}>{d.explore.tabProvinces}</a>
        </nav>
      </div>
      {provinces
        ? <ProvinceMap key={province} initial={province} d={d} lang={lang} cities={byProvince} />
        : <FeaturedCities cities={cities} lang={lang} t={d.home} />}
    </section>
  );
}
