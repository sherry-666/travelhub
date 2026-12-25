import Link from 'next/link';
import localFont from 'next/font/local';
import 'server-only';
import { getCityImage } from '@/lib/cityImages';
import { Heart } from './account/Heart';
import { cityItem } from './account/items';
import { getCities, getPoisByCity, getVideosAtPoi, getVideosByCity } from '@/lib/data';
import { fmt, href, mmss, tr, type Dict } from '@/lib/i18n';
import type { City, Locale, Poi, Video } from '@/lib/types';

// Only the single-character seals on ranked city photos use this brush font.
const sealFont = localFont({
  src: './fonts/MaShanZheng-Seals.woff2',
  preload: false,
  adjustFontFallback: false,
  fallback: ['var(--font-hanzi)'],
});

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
        {dests.map((x, i) => <DestCard key={x.city.id} x={x} rank={i + 1} lang={lang} d={d} />)}
      </ol>
    </section>
  );
}

function DestCard({ x, rank, lang, d }: { x: Dest; rank: number; lang: Locale; d: Dict }) {
  const { city: c } = x;
  const img = getCityImage(c.id);
  const cityHref = href(lang, `/city/${c.id}`);
  const name = tr(c.name, lang);
  return (
    <li className="relative flex flex-col bg-white border border-line rounded-[22px] overflow-hidden">
      <Link href={cityHref} className="group relative block h-44 overflow-hidden no-underline" style={{ background: c.tint }}>
        {img ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img.src} alt={img.shows ?? ''} loading="lazy" decoding="async" className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" style={{ objectPosition: img.position }} />
            <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[rgba(16,34,63,.5)] via-transparent to-transparent" />
          </>
        ) : (
          <span lang="zh" aria-hidden="true" className="absolute inset-0 flex items-center justify-center font-hanzi text-white text-[54px] leading-none">{c.zh}</span>
        )}
        <svg viewBox="0 0 200 60" preserveAspectRatio="none" className="absolute bottom-0 w-full h-8" aria-hidden="true">
          <path d="M0 42 Q 25 27 50 42 T 100 42 T 150 42 T 200 42" fill="none" stroke="rgba(255,255,255,.45)" strokeWidth="2" />
        </svg>
        <span className="absolute left-3 top-3 min-w-8 h-8 px-2 rounded-full bg-white text-ink text-sm font-bold flex items-center justify-center">{rank}</span>
        <span lang="zh" aria-hidden="true" className={`absolute right-3 bottom-3 w-10 h-10 rounded-[11px] border-2 border-white/80 text-white ${sealFont.className} text-[20px] flex items-center justify-center shadow-sm`} style={{ background: c.tint }}>{c.seal}</span>
      </Link>
      <Heart item={cityItem(c.id)} label={name} onImage />
      <div className="p-4 flex flex-col gap-3 flex-1">
        <div className="flex items-baseline justify-between gap-2 flex-wrap">
          <Link href={cityHref} className="font-serif text-[26px] leading-tight text-ink no-underline hover:underline">{name}</Link>
          <span className="text-[13px] text-muted-2">{fmt(d.common.videos, { n: x.videos.length })} · {fmt(x.creators === 1 ? d.home.creatorsOne : d.home.creatorsN, { n: x.creators })}</span>
        </div>
        {x.sights.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-bold tracking-[.06em] uppercase text-muted-2">{d.home.topSights}</span>
            <ul className="flex flex-wrap gap-1.5">
              {x.sights.slice(0, 3).map((p) => (
                <li key={p.id}>
                  <Link href={href(lang, `/sight/${p.id}`)} className="inline-flex items-center gap-1.5 min-h-9 px-3 rounded-full bg-[#EEF3FA] border border-line text-ink no-underline text-[13px] font-semibold hover:border-mist">
                    {tr(p.name, lang)}<span lang="zh" className="font-hanzi text-xs text-muted-2">{p.zh}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        <ul className="grid grid-cols-3 gap-2 mt-auto" aria-label={fmt(d.home.videosIn, { city: name })}>
          {x.videos.slice(0, 3).map((v) => (
            <li key={v.id}>
              <Link href={href(lang, `/video/${v.id}`)} title={v.title} className="relative block aspect-video rounded-[10px] overflow-hidden" style={{ background: c.tint }}>
                {v.youtubeVideoId && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`https://i.ytimg.com/vi/${v.youtubeVideoId}/mqdefault.jpg`} alt={v.title} loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
                )}
                <span className="absolute right-1 bottom-1 bg-[rgba(16,34,63,.85)] text-white text-[11px] font-semibold px-1.5 rounded">{mmss(v.durationSec)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </li>
  );
}
