'use client';
import Link from 'next/link';
import { fill } from '@/lib/i18nAccount';
import { BLUE, RED, stampFor, stampSVG } from '@/lib/stamps';
import { fpOf, isWant } from '@/lib/trip';
import styles from '../CityIntro.module.css';
import { useAccount } from './AccountProvider';
import { FootprintToggles, type FpCity } from './FootprintToggles';
import { BeenIcon, HeartIcon } from './icons';
import { cityItem } from './items';

export function CityFootprint({ city }: { city: FpCity }) {
  const { t, lang, state, saved, toggle } = useAccount();
  const fp = fpOf(state, city.id);
  const been = fp?.status === 'been';
  const want = fp?.status === 'want' || isWant(state, city.id);
  const bookmarked = saved('city', city.id);
  const label = fill(bookmarked ? t.removeX : t.saveX, { x: city.name });
  const stamp = stampFor({ ...city, en: city.name });
  const color = been ? RED : want ? BLUE : '#B1BDCE';

  return (
    <>
      <button type="button" className={styles.bookmark} aria-label={label} title={label} aria-pressed={bookmarked}
        onClick={() => void toggle(cityItem(city.id))}>
        <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-5-7 5V4a1 1 0 0 1 1-1Z" fill={bookmarked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      </button>
      <div className={styles.passport}>
        <div>
          <h2>{t.myFootprint}</h2>
          <p aria-live="polite" className={been ? styles.collected : want ? 'text-cobalt' : 'text-muted'}>
            {been ? <><BeenIcon />{t.stampCollected}</> : want ? t.want : t.stampPending}
          </p>
          <Link href={`/${lang}/my-footprint#passport`}>{t.viewPassport} →</Link>
        </div>
        <div className={styles.stamp} aria-hidden="true">
          <div dangerouslySetInnerHTML={{ __html: stampSVG({ ...stamp, color }, { uid: 'city-' + city.id, cityIntro: true }) }} />
          {fp?.fav && <HeartIcon />}
        </div>
      </div>
      <FootprintToggles city={city} details={false} />
    </>
  );
}
