import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { StaticPinMap } from '@/components/StaticPinMap';
import { Avatar, SampleTag } from '@/components/VideoCard';
import { getCity, getCreator, getPoi, getPois, getPoisByCity, getVideosAtPoi } from '@/lib/data';
import { fmt, getDict, href, isFallback, isLocale, mmss, tr, visitTime } from '@/lib/i18n';
import { LOCALES } from '@/lib/types';

export function generateStaticParams() {
  return LOCALES.flatMap((lang) => getPois().map((p) => ({ lang, slug: p.id })));
}

export async function generateMetadata({ params }: PageProps<'/[lang]/sight/[slug]'>): Promise<Metadata> {
  const { lang, slug } = await params;
  const p = getPoi(slug);
  if (!p || !isLocale(lang)) return {};
  return { title: tr(p.name, lang), description: tr(p.summary, lang) };
}

export default async function SightPage({ params }: PageProps<'/[lang]/sight/[slug]'>) {
  const { lang, slug } = await params;
  const p = getPoi(slug);
  if (!p || !isLocale(lang)) notFound();
  const d = getDict(lang);
  const city = getCity(p.cityId)!;
  const cityName = tr(city.name, lang);
  const seen = getVideosAtPoi(p.id);
  const more = getPoisByCity(city.id).filter((x) => x.id !== p.id).slice(0, 6);

  return (
    <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 flex flex-col gap-10">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <Link href={href(lang, '/destinations')}>{d.nav.destinations}</Link> / <Link href={href(lang, `/city/${city.id}`)}>{cityName}</Link> / {tr(p.name, lang)}
      </nav>

      <section className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div className="flex flex-col gap-4">
          <h1 className="font-serif text-[40px] sm:text-[52px] leading-[1.05]">{tr(p.name, lang)}</h1>
          <p lang="zh" className="font-hanzi text-xl text-muted">{p.zh}</p>
          <div className="flex flex-col gap-2">
            <h2 className="font-semibold text-sm text-cobalt uppercase tracking-wide">{d.poi.about}</h2>
            <p className="text-lg leading-relaxed text-ink">{tr(p.summary, lang)}</p>
            {isFallback(p.summary, lang) && <span className="text-xs text-muted">{d.common.englishOnly}</span>}
          </div>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Fact k={d.common.visitTime} v={visitTime(p.visitTime, d)} />
            <Fact k={d.poi.hours} v={d.poi.toFill} muted />
            <Fact k={d.poi.price} v={d.poi.toFill} muted />
            <Fact k={d.poi.getting} v={d.poi.toFill} muted />
          </dl>
        </div>
        <div className="bg-white border border-line rounded-[28px] p-4 flex flex-col gap-2">
          <StaticPinMap lng={p.lng} lat={p.lat} label={tr(p.name, lang)} />
          <p className="text-[13px] text-muted">{d.poi.coords}: {p.lat.toFixed(4)}, {p.lng.toFixed(4)}</p>
        </div>
      </section>

      {seen.length > 0 && (
        <section className="flex flex-col gap-4" aria-labelledby="seen-h">
          <div className="flex items-center gap-3"><h2 id="seen-h" className="font-serif text-3xl">{d.poi.inVideos}</h2><SampleTag d={d} /></div>
          <ul className="grid gap-3 grid-cols-1 md:grid-cols-2">
            {seen.map(({ video, stop }) => {
              const c = getCreator(video.creatorId)!;
              const t = stop.startSec ?? 0;
              return (
                <li key={video.id}>
                  <Link href={href(lang, `/video/${video.id}?t=${t}`)} className="flex items-center gap-4 bg-white border border-line rounded-[22px] p-4 no-underline text-ink hover:border-mist">
                    <Avatar initials={c.initials} tint={c.tint} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold leading-snug">{video.title}</span>
                      <span className="block text-[13px] text-muted">{c.name} · {video.language.toUpperCase()}</span>
                    </span>
                    <span className="shrink-0 h-9 px-3 rounded-full bg-line-soft text-cobalt text-sm font-semibold inline-flex items-center">▶ {fmt(d.poi.jumpAt, { t: mmss(t) })}</span>
                  </Link>
                </li>
              );
            })}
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

function Fact({ k, v, muted }: { k: string; v: string; muted?: boolean }) {
  return (
    <div className="bg-white border border-line rounded-[18px] p-4">
      <dt className="text-[13px] text-muted">{k}</dt>
      <dd className={muted ? 'text-[14px] text-muted-2 italic' : 'font-semibold'}>{v}</dd>
    </div>
  );
}
