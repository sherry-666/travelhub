import { cityScene, getCityImage, getPoiImage } from '@/lib/cityImages';
import { videoCard } from '@/lib/cards';
import { PhotoCredit } from '@/components/PhotoCredit';
import { MapView } from '@/components/MapView';
import { CopyName, CreatorClips } from './SightActions';
import styles from './sight.module.css';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Heart } from '@/components/account/Heart';
import { placeItem } from '@/components/account/items';
import { notFound } from 'next/navigation';
import { StaticPinMap } from '@/components/StaticPinMap';
import { Avatar, SampleTag, VideoCover } from '@/components/VideoCard';
import { LangTag } from '@/components/LangTag';
import { TagIcons } from '@/components/TagIcons';
import { isApprox, isNear, poiTags, tagsOf } from '@/lib/tags';
import { getCity, getCreator, getPoi, getPois, getPoisByCity, getRoute, getVideosAtPoi, loadData } from '@/lib/data';
import { fmt, getDict, href, isFallback, isLocale, mmss, tr, visitTime } from '@/lib/i18n';
import { pageMeta } from '@/lib/seo';
import { LOCALES, type Poi } from '@/lib/types';

// Data comes from MongoDB through an in-memory cache (see src/lib/data.ts).
export const revalidate = 3600;

export async function generateStaticParams() {
  await loadData();
  return LOCALES.flatMap((lang) => getPois().map((p) => ({ lang, slug: p.id })));
}

export async function generateMetadata({ params }: PageProps<'/[lang]/sight/[slug]'>): Promise<Metadata> {
  const { lang, slug } = await params;
  await loadData();
  const p = getPoi(slug);
  if (!p || !isLocale(lang)) notFound();
  const photo = getPoiImage(p.id) ?? getCityImage(p.cityId);
  return pageMeta(lang, `/sight/${encodeURIComponent(p.id)}`, {
    title: tr(p.name, lang),
    description: tr(p.summary, lang),
    image: photo && { url: photo.src, alt: photo.shows ?? tr(p.name, lang) },
  });
}

export default async function SightPage({ params }: PageProps<'/[lang]/sight/[slug]'>) {
  const { lang, slug } = await params;
  await loadData();
  const p = getPoi(slug);
  if (!p || !isLocale(lang)) notFound();
  const d = getDict(lang);
  const city = getCity(p.cityId)!;
  const cityName = tr(city.name, lang);
  // Each video once, with every time this place appears in it.
  const seen = [...getVideosAtPoi(p.id).reduce((m, { video, stop }) => {
    const e = m.get(video.id) ?? { video, times: [] as number[] };
    if (stop.startSec != null && stop.startSec >= 0) e.times.push(stop.startSec);
    return m.set(video.id, e);
  }, new Map<string, { video: ReturnType<typeof getVideosAtPoi>[number]['video']; times: number[] }>()).values()]
    .map((e) => ({ ...e, times: [...new Set(e.times)].sort((x, y) => x - y) }));
  const labels = {
    en: ['Copy Chinese name', 'Copied', 'Open map', 'View area', 'Location', 'Nearby places', 'Seen on YouTube'],
    es: ['Copiar nombre chino', 'Copiado', 'Abrir mapa', 'Ver zona', 'Ubicación', 'Lugares cercanos', 'En YouTube'],
    fr: ['Copier le nom chinois', 'Copié', 'Ouvrir la carte', 'Voir la zone', 'Localisation', 'À proximité', 'Sur YouTube'],
  }[lang];
  const [copy, copied, open, area, location, nearby, clips] = labels;
  const name = tr(p.name, lang);
  const img = getPoiImage(p.id);
  const art = cityScene(city.id);
  const cityUrl = href(lang, `/city/${city.id}`);
  const exact = (x: Poi) => !isApprox(x) && !isNear(x) && x.coordSource !== 'osm-area'
    && Number.isFinite(x.lat) && Number.isFinite(x.lng);
  const precise = exact(p);
  const center = isApprox(p) || !Number.isFinite(p.lat) || !Number.isFinite(p.lng) ? city : p;
  // "near" places get a pin too; the note under the map says it isn't the exact spot.
  const pinned = precise || (isNear(p) && center !== city);
  const mapUrl = precise
    ? `https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lng}#map=17/${p.lat}/${p.lng}`
    : `https://www.openstreetmap.org/#map=${center === city ? 12 : 15}/${center.lat}/${center.lng}`;
  const others = getPoisByCity(city.id).filter(x => x.id !== p.id);
  // Approximate straight-line distance in km for short distances in the same city.
  const close = precise ? others.filter(exact).map(x => ({
    x, km: 111.2 * Math.hypot(x.lat - p.lat, (x.lng - p.lng) * Math.cos(p.lat * Math.PI / 180)),
  })).filter(x => x.km <= 5).sort((a,b) => a.km - b.km) : [];
  const more = (close.length ? close.map(({x}) => x) : others).slice(0, 6);
  const creators = [...new Set(seen.map(e => e.video.creatorId))].map(id => getCreator(id)!);
  const vertical = p.zh && p.zh.length <= 7;

  return (
    <main className={styles.page}>
      <nav aria-label="Breadcrumb" className="text-sm text-muted mb-4">
        <Link href={href(lang, '/destinations')}>{d.nav.destinations}</Link> / <Link href={cityUrl}>{cityName}</Link> / {name}
      </nav>
      <section className={styles.hero} style={{ backgroundImage: `url("${img?.src ?? art}")` }}>
        <Heart item={placeItem(p.id, p.cityId)} label={name} onImage style={{ left: 12, top: 12 }} />
        {vertical && <div className={styles.scroll} lang="zh">{p.zh}<span>{city.seal || city.zh}</span></div>}
        <div className={styles.title}>
          <Link href={cityUrl}>{cityName} <span lang="zh">{city.zh}</span></Link>
          {!vertical && <div lang="zh">{p.zh}</div>}
          <h1>{name}</h1>
        </div>
      </section>
      {img && <PhotoCredit img={img} d={d} className="block mt-2 text-xs text-muted" />}
      <div className={styles.columns}>
        <section className={styles.about}>
          <h2>{d.poi.about}</h2>
          <p className="text-muted leading-relaxed">{tr(p.summary, lang)}</p>
          {isFallback(p.summary,lang) && <small>{d.common.englishOnly}</small>}
          <div className={styles.facts}>
            {p.visitTime && <span>{d.common.visitTime} · {visitTime(p.visitTime, d)}</span>}
            {d.poiTypes[p.type] && p.type !== 'other' && <span>{d.poiTypes[p.type]}</span>}
            <TagIcons tags={poiTags(p)} labels={d.tags} size={28} />
          </div>
          <div className={styles.actions}>
            {p.zh && <CopyName name={p.zh} copy={copy} copied={copied} />}
            <a href={mapUrl} target="_blank" rel="noopener noreferrer">{precise ? open : area} <svg aria-hidden="true" className="inline" width="15" height="15" viewBox="0 0 16 16" stroke="currentColor" fill="none" strokeWidth="1.6"><path d="M3 13 13 3M4 3h9v9"/></svg></a>
          </div>
          {p.tripUrl && <a className="inline-block mt-4 text-sm font-semibold" href={p.tripUrl} target="_blank" rel="noopener noreferrer">{d.poi.tripPlace} <svg aria-hidden="true" className="inline" width="15" height="15" viewBox="0 0 16 16" stroke="currentColor" fill="none" strokeWidth="1.6"><path d="M3 13 13 3M4 3h9v9"/></svg></a>}
        </section>

        {seen.length > 0 && <section className={styles.videos}>
          <h2 id="seen-h">{clips} {seen.some(e => e.video.sample) && <SampleTag d={d} />}</h2>
          <CreatorClips key={p.id} label={d.poi.whoCame} all={d.tags.all}
            creators={creators.map(c => ({ id: c.id, name: c.name, avatar: <Avatar initials={c.initials} tint={c.tint} src={c.avatar} size={52} /> }))}
            entries={seen.map(({ video, times }) => {
              const v = videoCard(video, lang);
              const url = v.href + (times.length ? `?t=${times[0]}` : '');
              return { id: v.id, creator: video.creatorId, body: (
                <article className={styles.clip}>
                  <Link className={styles.thumb} href={url} aria-label={v.title}>
                    <VideoCover v={v} photo={img?.src ?? art} />
                    <span aria-hidden="true"><svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><path d="M3 1 15 8 3 15Z"/></svg></span>
                  </Link>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <Link href={v.creatorHref}>{v.creatorName}</Link>
                      <LangTag lang={video.language} d={d} className="text-muted" />
                      <TagIcons tags={tagsOf(getRoute(v.id).map(s => s.poi))} labels={d.tags} size={20} />
                    </div>
                    <Link className="block text-ink font-semibold leading-tight my-1 no-underline" href={url}>{v.title}</Link>
                    <div className="flex flex-wrap gap-2">{times.map(t =>
                      <Link key={t} className={styles.time} href={v.href + '?t=' + t} aria-label={fmt(d.poi.jumpAt, { t: mmss(t) })}><svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><path d="M3 1 15 8 3 15Z"/></svg> {mmss(t)}</Link>)}</div>
                  </div>
                </article>
              ) };
            })} />
        </section>}

        <section className={styles.location}>
          <h2>{location}</h2>
          {p.address && <p className="mb-3" lang="zh">{p.address}</p>}
          <div className="rounded-2xl overflow-hidden">
            {pinned ? <StaticPinMap lat={p.lat} lng={p.lng} label={name} zoom={precise ? 15 : 14} />
              : <MapView points={[]} center={[center.lng, center.lat]} zoom={center === city ? 12 : 14} label={cityName} className="h-[300px]" />}
          </div>
          <p className="text-sm text-muted mt-2">{precise ? `${d.poi.coords}: ${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}`
            : center === city ? fmt(d.poi.approxNote, { city: cityName }) : isNear(p) ? d.poi.nearNote : area}</p>
        </section>
      </div>
      {!!more.length && <section className="mt-9">
        <h2 id="more-h">{close.length ? nearby : fmt(d.poi.otherSights, { city: cityName })}</h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {more.map(x => <li key={x.id}>
            <Link className={styles.more} href={href(lang, `/sight/${x.id}`)}>
              <span lang="zh">{x.zh}</span>
              <b>{tr(x.name,lang)}</b>
              <small>{tr(x.summary,lang)}</small>
            </Link>
          </li>)}
        </ul>
      </section>}
    </main>
  );
}
