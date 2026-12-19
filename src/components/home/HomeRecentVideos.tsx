import 'server-only';
import Link from 'next/link';
import { Zhi_Mang_Xing } from 'next/font/google';
import { featuredPlaces, videoCard } from '@/lib/cards';
import { cityScene } from '@/lib/cityImages';
import { getCity } from '@/lib/data';
import { href, tr, type Dict } from '@/lib/i18n';
import type { Locale, Video } from '@/lib/types';
import { HomeVideoRail } from './HomeVideoRail';
import type { HomeVideo } from './HomeVideoCard';
import styles from './HomeRecentVideos.module.css';

// Brush lettering for the city names and the seal on these cards only; loaded on demand.
const cardZh = Zhi_Mang_Xing({ variable: '--font-card-zh', weight: '400', preload: false });

// Two featured names fit on one line of the card when they are short; otherwise show one.
const FEATURED_CHARS = 30;
const fitFeatured = <T extends { name: string }>(places: T[]) =>
  places.length > 1 && places[0].name.length + places[1].name.length > FEATURED_CHARS ? places.slice(0, 1) : places;

/** Home page "Recent videos": the newest videos as large cards that keep the YouTube thumbnail whole. */
export function HomeRecentVideos({ videos, lang, d }: { videos: Video[]; lang: Locale; d: Dict }) {
  const cards: HomeVideo[] = videos.map((v) => {
    const cities = v.cityIds.flatMap((id) => {
      const c = getCity(id);
      return c ? [{ id: c.id, zh: c.zh, name: tr(c.name, lang), href: href(lang, `/city/${c.id}`) }] : [];
    });
    return {
      ...videoCard(v, lang),
      cities,
      // Shown only when no YouTube thumbnail loads: the first city's ink illustration.
      fallback: cityScene(v.cityIds[0] ?? ''),
      featured: fitFeatured(featuredPlaces(v.id, lang, 2)),
    };
  });
  if (!cards.length) return null;

  return (
    <section className={`${styles.section} ${cardZh.variable}`} aria-labelledby="recent-videos-title">
      <div className={styles.head}>
        <h2 id="recent-videos-title" className={styles.title}>
          {d.home.recentVideos}
          <span className={styles.seal} lang="zh" aria-hidden="true">新片</span>
        </h2>
        <Link href={href(lang, '/videos')} className={styles.all}>
          <span className="hidden sm:inline">{d.home.viewAllVideos}</span>
          <span className="sm:hidden">{d.common.viewAll}</span>
          <span aria-hidden="true"> →</span>
        </Link>
      </div>
      <HomeVideoRail cards={cards} d={d} />
    </section>
  );
}
