import Link from 'next/link';
import styles from './DiscoverCity.module.css';

export type CityLink = { id: string; zh: string; name: string; href: string };

/** The video's cities as tags under its title, each opening the city page. Separate destinations,
 *  in the video's own city order: no arrows or lines between them, so they never read as a route. */
export function VideoCityLinks({ cities, label }: { cities: CityLink[]; label: string }) {
  if (!cities.length) return null;
  return (
    <nav aria-label={label}>
      <ul className={styles.links}>
        {cities.map((c) => (
          <li key={c.id} className={styles.linkItem}>
            <Link href={c.href} className={styles.link}>
              <span lang="zh" className={styles.linkZh} aria-hidden="true">{c.zh}</span>
              <span className={styles.linkEn}>{c.name}</span>
              <ArrowUpRight className={styles.linkArrow} />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function ArrowUpRight({ className, size = 16 }: { className?: string; size?: number }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} aria-hidden="true" className={className}
      fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4.5 11.5 11.5 4.5M6 4.5h5.5V10" />
    </svg>
  );
}
