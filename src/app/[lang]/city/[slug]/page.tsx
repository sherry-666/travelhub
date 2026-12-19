import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { RouteMap } from '@/components/RouteMap';
import { VideoGrid } from '@/components/VideoGrid';
import { Avatar, SampleTag } from '@/components/VideoCard';
import { SightGrid } from '@/components/SightGrid';
import { TagIcons } from '@/components/TagIcons';
import { isApprox, poiTags, tagsOf } from '@/lib/tags';
import { videoCard } from '@/lib/cards';
import { getCities, getCity, getCreator, getPoiCreatorCount, getPoisByCity, getRoute, getVideosAtPoi, getVideosByCity, loadData } from '@/lib/data';
import { fmt, getDict, href, isLocale, tr, visitTime } from '@/lib/i18n';
import { LOCALES } from '@/lib/types';
import { cityScene, getCityImage } from '@/lib/cityImages';
import { PhotoCredit } from '@/components/PhotoCredit';
import { ProvinceIcon } from '@/components/ProvinceIcon';
import { CityFootprint } from '@/components/account/CityFootprint';
import styles from '@/components/CityIntro.module.css';
import PROVINCES from '@/lib/provinceNames.json';

const PROV = PROVINCES as Record<string, { zh: string; en: string; es?: string; fr?: string; name: string }>;

// Shorten only unambiguous month ranges. Keep free-form and translated advice intact.
function compactSeason(value: string) {
  const month = '(January|February|March|April|May|June|July|August|September|October|November|December)';
  const range = new RegExp(`^${month} to ${month}$`);
  const parts = value.split(', ');
  return parts.every(part => range.test(part))
    ? parts.map(part => part.replace(range, (_, a, b) => `${a.slice(0, 3)}–${b.slice(0, 3)}`)).join(' · ')
    : value;
}

// Data comes from MongoDB through a cache that refreshes hourly (see src/lib/data.ts).
export const revalidate = 3600;

export async function generateStaticParams() {
  await loadData();
  return LOCALES.flatMap((lang) => getCities().map((c) => ({ lang, slug: c.id })));
}

export async function generateMetadata({ params }: PageProps<'/[lang]/city/[slug]'>): Promise<Metadata> {
  const { lang, slug } = await params;
  await loadData();
  const c = getCity(slug);
  if (!c || !isLocale(lang)) return {};
  return { title: tr(c.name, lang), description: tr(c.tagline, lang) };
}

export default async function CityPage({ params }: PageProps<'/[lang]/city/[slug]'>) {
  const { lang, slug } = await params;
  await loadData();
  const c = getCity(slug);
  if (!c || !isLocale(lang)) notFound();
  const d = getDict(lang);
  const name = tr(c.name, lang);
  const prov = PROV[c.provinceId];
  const pois = getPoisByCity(c.id);
  const img = getCityImage(c.id);
  const videos = getVideosByCity(c.id);
  const cards = videos.map((v) => videoCard(v, lang));
  // Each video's exact-spot places in this city, so the map can highlight them (no lines).
  const mapVideos = videos.map((v) => ({
    id: v.id, label: `${getCreator(v.creatorId)!.name}: ${v.title}`, color: getCreator(v.creatorId)!.tint,
    poiIds: [...new Set(getRoute(v.id).filter((s) => s.poi.cityId === c.id && !isApprox(s.poi)).map((s) => s.poiId))],
  })).filter((r) => r.poiIds.length > 0);

  // Creators who checked in here: their videos in this city and the places they stopped at.
  const byCreator = new Map<string, { videos: number; poiIds: Set<string> }>();
  for (const v of videos) {
    const e = byCreator.get(v.creatorId) ?? { videos: 0, poiIds: new Set<string>() };
    e.videos += 1;
    for (const s of getRoute(v.id)) if (s.poi.cityId === c.id) e.poiIds.add(s.poiId);
    byCreator.set(v.creatorId, e);
  }
  const who = [...byCreator.entries()].map(([id, e]) => {
    const cr = getCreator(id)!;
    const places = pois.filter((p) => e.poiIds.has(p.id));
    return { cr, videos: e.videos, places: places.length, tags: tagsOf(places) };
  }).sort((a, b) => b.videos - a.videos || b.places - a.places);

  // Popular places first: featured by the most creators, then in the most videos (each video once).
  const popular = pois.map((p, i) => ({ p, i, creators: getPoiCreatorCount(p.id), videos: new Set(getVideosAtPoi(p.id).map((x) => x.video.id)).size }))
    .sort((x, y) => y.creators - x.creators || y.videos - x.videos || x.i - y.i);

  return (
    <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 flex flex-col gap-10">
      <nav aria-label="Breadcrumb" className="text-sm text-muted"><Link href={href(lang, '/destinations')}>{d.nav.destinations}</Link> / {name}</nav>

      {img && (
        <figure className="m-0 flex flex-col gap-2">
          <div className="relative h-[220px] sm:h-[320px] rounded-[28px] overflow-hidden border border-line" style={{ background: c.tint }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img.src} alt={img.shows ?? name} className="absolute inset-0 w-full h-full object-cover" />
            <svg viewBox="0 0 200 60" preserveAspectRatio="none" className="absolute bottom-0 w-full h-10" aria-hidden="true">
              <path d="M0 42 Q 25 27 50 42 T 100 42 T 150 42 T 200 42" fill="none" stroke="rgba(255,255,255,.5)" strokeWidth="2" />
            </svg>
          </div>
          <figcaption className="text-[12px] text-muted-2 px-2"><PhotoCredit img={img} d={d} /></figcaption>
        </figure>
      )}

      <section className={styles.intro} aria-labelledby="city-heading">
        <div className={styles.story}>
          {prov && (
            <Link href={`${href(lang, '/destinations')}#provinces/${c.provinceId}`} className={styles.province}>
              <ProvinceIcon id={c.provinceId} size={32} />
              <span><span lang="zh" className="font-hanzi">{prov.zh}</span>  {prov[lang] ?? prov.en}</span>
              <span>·  {fmt(d.city.inProvince, { province: prov.name.replace('\n', ' ') })} <svg aria-hidden="true" className="inline" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M3 13 13 3M4 3h9v9" /></svg></span>
            </Link>
          )}
          <h1 id="city-heading" className={styles.title}>{name} <span lang="zh">{c.zh}</span></h1>
          <p className="text-lg text-cobalt font-semibold">{tr(c.tagline, lang)}</p>
          <p className="text-muted max-w-[68ch] leading-relaxed">{tr(c.intro, lang)}</p>
          {c.tripUrl && <a href={c.tripUrl} target="_blank" rel="noopener noreferrer" className="self-start h-11 px-4 rounded-full bg-cobalt text-white font-semibold inline-flex items-center no-underline">{fmt(d.city.tripCity, { city: name })} ↗</a>}
          <div aria-hidden="true" className={styles.scene} style={{ backgroundImage: `url("${cityScene(c.id)}")` }} />
        </div>
        <div className={styles.card}>
          <dl className={styles.facts}>
            <div>
              <dt>
                <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M7 3v4m10-4v4M3 10h18M8 14h.5m3.5 0h.5m3.5 0h.5M8 17h.5m3.5 0h.5" /></svg>
                {d.common.bestTime}
              </dt>
              <dd>{compactSeason(tr(c.bestTime, lang))}</dd>
            </div>
            <div>
              <dt>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 19v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5M2 17h20M4 12V6a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v6M7 12V9h4v3m2 0V9h4v3" /></svg>
                {d.common.days}
              </dt>
              <dd>{fmt(d.common.daysValue, { n: c.daysSuggested })}</dd>
            </div>
          </dl>
          <CityFootprint city={{ id: c.id, name, zh: c.zh, seal: c.seal }} />
        </div>
      </section>

      <section className="bg-white border border-line rounded-[28px] p-4 sm:p-5 flex flex-col gap-3" aria-labelledby="map-h">
        <h2 id="map-h" className="font-serif text-2xl">{d.city.mapTitle}</h2>
        <RouteMap label={d.city.mapTitle} allLabel={d.common.viewAll}
          sights={[
            ...pois.filter((p) => !isApprox(p)).map((p) => ({ id: p.id, name: tr(p.name, lang), lng: p.lng, lat: p.lat, href: href(lang, `/sight/${p.id}`) })),
            ...(pois.some(isApprox) ? [{ id: 'city-area', name: fmt(d.common.approxArea, { city: name }), lng: c.lng, lat: c.lat, href: '#sights-h' }] : []),
          ]}
          videos={mapVideos} />
        <p className="text-[13px] text-muted">{d.common.straightLines}{pois.some(isApprox) ? ` ${d.common.approxMap}` : ''}</p>
      </section>

      {who.length > 0 && (
        <section className="flex flex-col gap-4" aria-labelledby="who-h">
          <div className="flex items-center gap-3"><h2 id="who-h" className="font-serif text-3xl">{d.city.whoCame}</h2>{who.some((w) => w.cr.sample) && <SampleTag d={d} />}</div>
          <ul className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {who.map(({ cr, videos: nv, places, tags }) => (
              <li key={cr.id}>
                <Link href={href(lang, `/creator/${cr.id}`)} className="flex items-center gap-3 h-full bg-white border border-line rounded-[22px] p-4 no-underline text-ink hover:border-mist">
                  <Avatar initials={cr.initials} tint={cr.tint} src={cr.avatar} size={48} />
                  <span className="flex flex-col gap-1 min-w-0">
                    <span className="font-semibold text-[17px]">{cr.name}</span>
                    <span className="text-[13px] text-muted">{fmt(d.city.creatorVideos, { n: nv })} · {fmt(d.city.creatorPlaces, { n: places })}</span>
                  </span>
                  <span className="ml-auto"><TagIcons tags={tags} labels={d.tags} size={26} /></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-4" aria-labelledby="sights-h">
        <h2 id="sights-h" className="font-serif text-3xl">{fmt(d.city.sightsTitle, { city: name })}</h2>
        <SightGrid d={d} cityId={c.id} sights={popular.map(({ p, videos: n }) => {
          return {
            id: p.id, name: tr(p.name, lang), zh: p.zh, summary: tr(p.summary, lang), href: href(lang, `/sight/${p.id}`),
            meta: `${visitTime(p.visitTime, d)}${n ? ` · ${fmt(d.city.inVideos, { n })}` : ''}`, tags: poiTags(p), tripUrl: p.tripUrl,
          };
        })} />
      </section>

      <section className="flex flex-col gap-4" aria-labelledby="routes-h">
        <div className="flex items-center gap-3"><h2 id="routes-h" className="font-serif text-3xl">{fmt(d.city.routesTitle, { city: name })}</h2>{videos.some((v) => v.sample) && <SampleTag d={d} />}</div>
        <VideoGrid cards={cards} d={d} />
      </section>
    </main>
  );
}
