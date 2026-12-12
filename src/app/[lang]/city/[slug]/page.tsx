import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { RouteMap } from '@/components/RouteMap';
import { VideoGrid } from '@/components/VideoGrid';
import { SampleTag } from '@/components/VideoCard';
import { videoCard } from '@/lib/cards';
import { getCities, getCity, getCreator, getPoisByCity, getRoute, getVideosAtPoi, getVideosByCity } from '@/lib/data';
import { fmt, getDict, href, isLocale, tr, visitTime } from '@/lib/i18n';
import { LOCALES } from '@/lib/types';

export function generateStaticParams() {
  return LOCALES.flatMap((lang) => getCities().map((c) => ({ lang, slug: c.id })));
}

export async function generateMetadata({ params }: PageProps<'/[lang]/city/[slug]'>): Promise<Metadata> {
  const { lang, slug } = await params;
  const c = getCity(slug);
  if (!c || !isLocale(lang)) return {};
  return { title: tr(c.name, lang), description: tr(c.tagline, lang) };
}

export default async function CityPage({ params }: PageProps<'/[lang]/city/[slug]'>) {
  const { lang, slug } = await params;
  const c = getCity(slug);
  if (!c || !isLocale(lang)) notFound();
  const d = getDict(lang);
  const name = tr(c.name, lang);
  const pois = getPoisByCity(c.id);
  const videos = getVideosByCity(c.id);
  const cards = videos.map((v) => videoCard(v, lang));
  const routes = videos.map((v) => ({
    id: v.id, label: `${getCreator(v.creatorId)!.name}: ${v.title}`, color: getCreator(v.creatorId)!.tint,
    coords: getRoute(v.id).filter((s) => s.poi.cityId === c.id).map((s) => [s.poi.lng, s.poi.lat] as [number, number]),
  })).filter((r) => r.coords.length > 1);

  return (
    <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 flex flex-col gap-10">
      <nav aria-label="Breadcrumb" className="text-sm text-muted"><Link href={href(lang, '/destinations')}>{d.nav.destinations}</Link> / {name}</nav>

      <section className="grid gap-6 lg:grid-cols-[auto_1fr_auto] items-start">
        <span lang="zh" aria-hidden="true" className="w-24 h-24 rounded-[22px] text-white font-hanzi text-[52px] flex items-center justify-center" style={{ background: c.tint }}>{c.seal}</span>
        <div className="flex flex-col gap-3">
          <h1 className="font-serif text-[44px] sm:text-[56px] leading-none">{name} <span lang="zh" className="font-hanzi text-[0.55em] text-muted align-middle">{c.zh}</span></h1>
          <p className="text-lg text-cobalt font-semibold">{tr(c.tagline, lang)}</p>
          <p className="text-muted max-w-[68ch] leading-relaxed">{tr(c.intro, lang)}</p>
        </div>
        <dl className="grid grid-cols-2 lg:grid-cols-1 gap-3 lg:w-[240px]">
          <div className="bg-white border border-line rounded-[18px] p-4"><dt className="text-[13px] text-muted">{d.common.bestTime}</dt><dd className="font-semibold">{tr(c.bestTime, lang)}</dd></div>
          <div className="bg-white border border-line rounded-[18px] p-4"><dt className="text-[13px] text-muted">{d.common.days}</dt><dd className="font-semibold">{fmt(d.common.daysValue, { n: c.daysSuggested })}</dd></div>
        </dl>
      </section>

      <section className="bg-white border border-line rounded-[28px] p-4 sm:p-5 flex flex-col gap-3" aria-labelledby="map-h">
        <h2 id="map-h" className="font-serif text-2xl">{d.city.mapTitle}</h2>
        <RouteMap label={d.city.mapTitle} allLabel={d.common.viewAll}
          sights={pois.map((p) => ({ id: p.id, name: tr(p.name, lang), lng: p.lng, lat: p.lat, href: href(lang, `/sight/${p.id}`) }))}
          routes={routes} />
        <p className="text-[13px] text-muted">{d.common.straightLines}</p>
      </section>

      <section className="flex flex-col gap-4" aria-labelledby="sights-h">
        <h2 id="sights-h" className="font-serif text-3xl">{fmt(d.city.sightsTitle, { city: name })}</h2>
        <ul className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {pois.map((p) => {
            const n = getVideosAtPoi(p.id).length;
            return (
              <li key={p.id}>
                <Link href={href(lang, `/sight/${p.id}`)} className="flex flex-col gap-1.5 h-full bg-white border border-line rounded-[22px] p-4 no-underline text-ink hover:border-mist">
                  <span className="flex items-baseline justify-between gap-2"><span className="font-semibold text-[17px]">{tr(p.name, lang)}</span><span lang="zh" className="font-hanzi text-sm text-muted shrink-0">{p.zh}</span></span>
                  <span className="text-[14px] text-muted leading-snug line-clamp-2">{tr(p.summary, lang)}</span>
                  <span className="text-[13px] text-muted-2 mt-auto pt-1">{visitTime(p.visitTime, d)}{n ? ` · ${fmt(d.city.inVideos, { n })}` : ''}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="flex flex-col gap-4" aria-labelledby="routes-h">
        <div className="flex items-center gap-3"><h2 id="routes-h" className="font-serif text-3xl">{fmt(d.city.routesTitle, { city: name })}</h2><SampleTag d={d} /></div>
        <VideoGrid cards={cards} d={d} />
      </section>
    </main>
  );
}
