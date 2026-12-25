import Link from 'next/link';
import 'server-only';
import { getCityImage } from '@/lib/cityImages';
import { DestCard, type DestData } from './DestCard';
import { getCities, getPoisByCity, getVideosAtPoi, getVideosByCity } from '@/lib/data';
import { fmt, href, mmss, tr, type Dict } from '@/lib/i18n';
import type { City, Locale, Poi, Video } from '@/lib/types';

/** Places that are not sights (food, shopping, lodging) stay out of "Top sights". */
const NOT_SIGHTS = new Set(['restaurant', 'cafe', 'market', 'food-street', 'shop', 'hotel']);

type Dest = { city: City; videos: Video[]; creators: number; sights: Poi[] };

/**
 * Top destinations: the cities the most creators have filmed in, then the most videos,
 * then the most places with a Trip.com page, then the newest upload.
 * Top sights: the city's sights that the most videos stop at, those with a Trip.com page first.
 */
export function getTopDestinations(n: number): Dest[] {
  const dests = getCities().map((city) => {
    const videos = getVideosByCity(city.id); // newest first
    const pois = getPoisByCity(city.id);
    const seen = (p: Poi) => new Set(getVideosAtPoi(p.id).map((x) => x.video.id)).size;
    const sights = pois
      .filter((p) => !NOT_SIGHTS.has(p.type))
      .map((p) => ({ p, n: seen(p) }))
      .filter((x) => x.n > 0)
      .sort((a, b) => b.n - a.n || Number(!!b.p.tripUrl) - Number(!!a.p.tripUrl))
      .map((x) => x.p);
    return {
      city, videos, sights,
      creators: new Set(videos.map((v) => v.creatorId)).size,
      trip: pois.filter((p) => p.tripUrl).length,
      newest: videos.length ? Date.parse(videos[0].publishedAt!) : 0,
    };
  });
  return dests
    .filter((x) => x.videos.length > 0)
    .sort((a, b) => b.creators - a.creators || b.videos.length - a.videos.length || b.trip - a.trip || b.newest - a.newest)
    .slice(0, n);
}

/** What a destination card shows, as plain data: it is also drawn in the browser for a chosen province. */
export function destData(x: Dest, lang: Locale, d: Dict): DestData {
  const { city: c } = x;
  const img = getCityImage(c.id);
  const name = tr(c.name, lang);
  return {
    id: c.id, href: href(lang, `/city/${c.id}`), name, zh: c.zh, seal: c.seal, tint: c.tint,
    img: img && { src: img.src, alt: img.shows ?? '', position: img.position },
    count: `${x.videos.length === 1 ? d.creator.video : fmt(d.common.videos, { n: x.videos.length })} · ${fmt(x.creators === 1 ? d.home.creatorsOne : d.home.creatorsN, { n: x.creators })}`,
    videosIn: fmt(d.home.videosIn, { city: name }),
    sights: x.sights.slice(0, 3).map((p) => ({ id: p.id, href: href(lang, `/sight/${p.id}`), name: tr(p.name, lang), zh: p.zh })),
    videos: x.videos.slice(0, 3).map((v) => ({ id: v.id, href: href(lang, `/video/${v.id}`), title: v.title, yt: v.youtubeVideoId ?? undefined, time: mmss(v.durationSec) })),
  };
}

/** allHref: where the "All destinations" link goes (default the Explore page). */
export function TopDestinations({ lang, d, allHref }: { lang: Locale; d: Dict; allHref?: string }) {
  const dests = getTopDestinations(6);
  if (!dests.length) return null;
  return (
    <section className="flex flex-col gap-4" aria-labelledby="top-dest-title">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="flex flex-col gap-1">
          <h2 id="top-dest-title" className="font-serif text-3xl">{d.home.topDest}</h2>
          <p className="text-[15px] text-muted">{d.home.topDestSub}</p>
        </div>
        <Link href={allHref ?? `${href(lang, '/destinations')}#top`} className="font-semibold">{d.home.allDestinations} →</Link>
      </div>
      <ol className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        {dests.map((x, i) => <DestCard key={x.city.id} x={destData(x, lang, d)} rank={i + 1} topSights={d.home.topSights} />)}
      </ol>
    </section>
  );
}
