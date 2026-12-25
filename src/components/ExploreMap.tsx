'use client';

import type { Dict } from '@/lib/i18n';
import type { Locale } from '@/lib/types';
import { FeaturedCities, type FeaturedCity } from './FeaturedCities';
import { ProvinceMap, type ProvinceOption } from './ProvinceMap';
import { useProvince } from './useProvince';
import styles from './InkHero.module.css';

export function ExploreMap({ cities, provinces, lang, d }: {
  cities: FeaturedCity[]; provinces: ProvinceOption[]; lang: Locale; d: Dict;
}) {
  const { open, province } = useProvince();
  const showProvinces = open || !cities.length;
  return (
    <section id="provinces" className={styles.hero} aria-labelledby="explore-title">
      <div className={styles.heading} id="cities">
        <h1 id="explore-title" className={styles.title}>{d.home.exploreChina}<span lang="zh" aria-hidden="true">山河</span></h1>
        <nav className={styles.switcher} aria-label={d.nav.destinations}>
          {!!cities.length && <a href="#cities" aria-current={!showProvinces ? 'true' : undefined}>{d.explore.tabCities}</a>}
          <a href="#provinces" aria-current={showProvinces ? 'true' : undefined}>{d.explore.tabProvinces}</a>
        </nav>
      </div>
      {showProvinces
        ? <ProvinceMap province={province} options={provinces} d={d} lang={lang} />
        : <FeaturedCities cities={cities} lang={lang} t={d.home} />}
    </section>
  );
}
