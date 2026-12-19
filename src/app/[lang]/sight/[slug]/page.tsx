import type { Metadata } from 'next';
import Link from 'next/link';
import { Heart } from '@/components/account/Heart';
import { placeItem } from '@/components/account/items';
import { notFound } from 'next/navigation';
import { StaticPinMap } from '@/components/StaticPinMap';
import { Avatar, SampleTag } from '@/components/VideoCard';
import { LangTag } from '@/components/LangTag';
import { TagIcons } from '@/components/TagIcons';
import { isApprox, isNear, poiTags, tagsOf } from '@/lib/tags';
import { getCity, getCreator, getPoi, getPois, getPoisByCity, getRoute, getVideosAtPoi, loadData } from '@/lib/data';
import { fmt, getDict, href, isFallback, isLocale, mmss, tr, visitTime } from '@/lib/i18n';
import { LOCALES } from '@/lib/types';

// Data comes from MongoDB through a cache that refreshes hourly (see src/lib/data.ts).
export const revalidate = 3600;

export async function generateStaticParams() {
  await loadData();
  return LOCALES.flatMap((lang) => getPois().map((p) => ({ lang, slug: p.id })));
}

export async function generateMetadata({ params }: PageProps<'/[lang]/sight/[slug]'>): Promise<Metadata> {
  const { lang, slug } = await params;
  await loadData();
  const p = getPoi(slug);
  if (!p || !isLocale(lang)) return {};
  return { title: tr(p.name, lang), description: tr(p.summary, lang) };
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
    e.times.push(stop.startSec ?? 0);
    return m.set(video.id, e);
  }, new Map<string, { video: ReturnType<typeof getVideosAtPoi>[number]['video']; times: number[] }>()).values()]
    .map((e) => ({ ...e, times: [...new Set(e.times)].sort((x, y) => x - y) }));
  const more = getPoisByCity(city.id).filter((x) => x.id !== p.id).slice(0, 6);
  const tags = poiTags(p);
  // Creators who came here, with how many of their videos stop at this place.
  const creators = [...seen.reduce((m, { video }) => m.set(video.creatorId, (m.get(video.creatorId) ?? 0) + 1), new Map<string, number>())]
    .map(([id, n]) => ({ c: getCreator(id)!, n }));

  return (
    <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 flex flex-col gap-10">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <Link href={href(lang, '/destinations')}>{d.nav.destinations}</Link> / <Link href={href(lang, `/city/${city.id}`)}>{cityName}</Link> / {tr(p.name, lang)}
      </nav>

      <section className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div className="flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <h1 className="font-serif text-[40px] sm:text-[52px] leading-[1.05]">{tr(p.name, lang)}</h1>
            <Heart item={placeItem(p.id, p.cityId)} label={tr(p.name, lang)} className="mt-0.5 sm:mt-1.5" />
          </div>
          <p lang="zh" className="font-hanzi text-xl text-muted">{p.zh}</p>
          {(tags.length > 0 || p.tripUrl) && (
            <div className="flex flex-wrap items-center gap-3">
              <TagIcons tags={tags} labels={d.tags} size={34} />
              {p.tripUrl && <a href={p.tripUrl} target="_blank" rel="noopener noreferrer" className="h-10 px-4 rounded-full bg-cobalt text-white text-sm font-semibold inline-flex items-center no-underline">{d.poi.tripPlace} ↗</a>}
            </div>
          )}
          <div className="flex flex-col gap-2">
            <h2 className="font-semibold text-sm text-cobalt uppercase tracking-wide">{d.poi.about}</h2>
            <p className="text-lg leading-relaxed text-ink">{tr(p.summary, lang)}</p>
            {isFallback(p.summary, lang) && <span className="text-xs text-muted">{d.common.englishOnly}</span>}
          </div>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Fact k={d.common.visitTime} v={visitTime(p.visitTime, d)} />
            {p.address && <Fact k={d.common.signAddress} v={p.address} zh />}
            <Fact k={d.poi.hours} v={d.poi.toFill} muted />
            <Fact k={d.poi.price} v={d.poi.toFill} muted />
            <Fact k={d.poi.getting} v={d.poi.toFill} muted />
          </dl>
        </div>
        <div className="bg-white border border-line rounded-[28px] p-4 flex flex-col gap-2">
          {isApprox(p) ? (
            <>
              <StaticPinMap lng={city.lng} lat={city.lat} label={cityName} zoom={12} />
              <p className="text-[13px] text-muted">{fmt(d.poi.approxNote, { city: cityName })}</p>
            </>
          ) : (
            <>
              <StaticPinMap lng={p.lng} lat={p.lat} label={tr(p.name, lang)} />
              <p className="text-[13px] text-muted">{d.poi.coords}: {p.lat.toFixed(4)}, {p.lng.toFixed(4)}</p>
              {isNear(p) && <p className="text-[13px] text-muted">{d.poi.nearNote}</p>}
            </>
          )}
        </div>
      </section>

      {seen.length > 0 && (
        <section className="flex flex-col gap-4" aria-labelledby="seen-h">
          <div className="flex items-center gap-3"><h2 id="seen-h" className="font-serif text-3xl">{d.poi.inVideos}</h2>{seen.some((x) => x.video.sample) && <SampleTag d={d} />}</div>
          <ul className="grid gap-3 grid-cols-1 md:grid-cols-2">
            {seen.map(({ video, times }) => {
              const c = getCreator(video.creatorId)!;
              return (
                <li key={video.id} className="relative flex items-center gap-4 bg-white border border-line rounded-[22px] p-4 hover:border-mist">
                  <Avatar initials={c.initials} tint={c.tint} src={c.avatar} />
                  <span className="min-w-0 flex-1">
                    <Link href={href(lang, `/video/${video.id}?t=${times[0]}`)} className="block font-semibold leading-snug text-ink no-underline hover:underline">{video.title}</Link>
                    <span className="flex items-center gap-2 text-[13px] text-muted mt-0.5">{c.name}<LangTag lang={video.language} d={d} className="bg-line-soft text-cobalt" /><TagIcons tags={tagsOf(getRoute(video.id).map((s) => s.poi))} labels={d.tags} size={22} /></span>
                  </span>
                  <span className="shrink-0 flex flex-col sm:flex-row flex-wrap items-end gap-1.5">
                    {times.map((t) => (
                      <Link key={t} href={href(lang, `/video/${video.id}?t=${t}`)} className="h-9 px-3 rounded-full bg-line-soft text-cobalt text-sm font-semibold inline-flex items-center no-underline tabular-nums hover:bg-cobalt hover:text-white">▶ {fmt(d.poi.jumpAt, { t: mmss(t) })}</Link>
                    ))}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {creators.length > 0 && (
        <section className="flex flex-col gap-4" aria-labelledby="who-h">
          <div className="flex items-center gap-3"><h2 id="who-h" className="font-serif text-3xl">{d.poi.whoCame}</h2>{creators.some((x) => x.c.sample) && <SampleTag d={d} />}</div>
          <ul className="flex flex-wrap gap-2">
            {creators.map(({ c, n }) => (
              <li key={c.id}>
                <Link href={href(lang, `/creator/${c.id}`)} className="flex items-center gap-2 h-12 pl-1.5 pr-4 bg-white border border-line rounded-full no-underline text-ink font-semibold hover:border-mist">
                  <Avatar initials={c.initials} tint={c.tint} src={c.avatar} size={36} />{c.name}<span className="text-[13px] font-normal text-muted">{fmt(d.city.creatorVideos, { n })}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-4" aria-labelledby="more-h">
        <h2 id="more-h" className="font-serif text-3xl">{fmt(d.poi.otherSights, { city: cityName })}</h2>
        <ul className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {more.map((x) => (
            <li key={x.id}>
              <Link href={href(lang, `/sight/${x.id}`)} className="flex flex-col gap-1 h-full bg-white border border-line rounded-[22px] p-4 no-underline text-ink hover:border-mist">
                <span className="font-semibold">{tr(x.name, lang)}</span>
                <span className="text-[13px] text-muted line-clamp-2">{tr(x.summary, lang)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

function Fact({ k, v, muted, zh }: { k: string; v: string; muted?: boolean; zh?: boolean }) {
  return (
    <div className="bg-white border border-line rounded-[18px] p-4">
      <dt className="text-[13px] text-muted">{k}</dt>
      <dd lang={zh ? 'zh' : undefined} className={muted ? 'text-[14px] text-muted-2 italic' : zh ? 'font-semibold font-hanzi' : 'font-semibold'}>{v}</dd>
    </div>
  );
}
