import type { Metadata } from 'next';
import Link from 'next/link';
import { Heart } from '@/components/account/Heart';
import { videoItem } from '@/components/account/items';
import { notFound } from 'next/navigation';
import { VideoRoute, type RouteStop } from '@/components/VideoRoute';
import { Avatar, SampleTag } from '@/components/VideoCard';
import { TagIcons } from '@/components/TagIcons';
import { LangTag } from '@/components/LangTag';
import { isApprox, poiTags, tagsOf } from '@/lib/tags';
import { getCity, getCreator, getRoute, getTrip, getVideo, loadData } from '@/lib/data';
import { dateFmt, fmt, getDict, href, isLocale, placesLabel, tr } from '@/lib/i18n';
import { placeCount } from '@/lib/places';

// Data comes from MongoDB through a cache that refreshes hourly (see src/lib/data.ts).
export const revalidate = 3600;

export async function generateMetadata({ params }: PageProps<'/[lang]/video/[id]'>): Promise<Metadata> {
  const { id } = await params;
  await loadData();
  const v = getVideo(id);
  return v ? { title: v.title } : {};
}

export default async function VideoPage({ params, searchParams }: PageProps<'/[lang]/video/[id]'>) {
  const { lang, id } = await params;
  await loadData();
  const v = getVideo(id);
  if (!v || !isLocale(lang)) notFound();
  const d = getDict(lang);
  const c = getCreator(v.creatorId)!;
  const trip = v.tripId ? getTrip(v.tripId) : undefined;
  const route = getRoute(v.id);
  const q = await searchParams;
  const tParam = Number(Array.isArray(q.t) ? q.t[0] : q.t);
  const initialT = Number.isFinite(tParam) && tParam >= 0 ? Math.min(tParam, v.durationSec) : 0;

  const stops: RouteStop[] = route.map((s) => ({
    seq: s.seq, poiId: s.poiId, name: tr(s.poi.name, lang), zh: s.poi.zh, lng: s.poi.lng, lat: s.poi.lat,
    startSec: s.startSec ?? 0, note: tr(s.note, lang), legToNext: tr(s.legToNext, lang), sightHref: href(lang, `/sight/${s.poiId}`),
    tags: poiTags(s.poi), approx: isApprox(s.poi), address: s.poi.address, cityId: s.poi.cityId,
    cityName: tr(getCity(s.poi.cityId)?.name, lang), typeLabel: d.poiTypes[s.poi.type] ?? d.poiTypes.other,
  }));
  const areaCity = getCity(route.find((s) => isApprox(s.poi))?.poi.cityId ?? '');
  const area = areaCity ? { lng: areaCity.lng, lat: areaCity.lat, label: fmt(d.common.approxArea, { city: tr(areaCity.name, lang) }) } : undefined;
  const tags = tagsOf(route.map((s) => s.poi));

  return (
    <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 flex flex-col gap-6">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <Link href={href(lang, '/destinations')}>{d.nav.destinations}</Link> / {v.cityIds.map((cid, i) => (
          <span key={cid}>{i > 0 && ' · '}<Link href={href(lang, `/city/${cid}`)}>{tr(getCity(cid)?.name, lang)}</Link></span>
        ))}
      </nav>
      <header className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <h1 className="font-serif text-[34px] sm:text-[44px] leading-[1.1]">{v.title}</h1>
          <Heart item={videoItem(v.id, v.cityIds[0], v.creatorId)} label={v.title} className="sm:mt-1" />
        </div>
        {tags.length > 0 && <TagIcons tags={tags} labels={d.tags} size={34} />}
        <div className="flex flex-wrap items-center gap-3 text-[15px] text-muted">
          <Link href={href(lang, `/creator/${c.id}`)} className="flex items-center gap-2 no-underline text-ink font-semibold hover:underline">
            <Avatar initials={c.initials} tint={c.tint} src={c.avatar} size={36} />{c.name}
          </Link>
          <LangTag lang={v.language} d={d} className="bg-line-soft text-cobalt" />
          <span>· {placesLabel(d, placeCount(stops))}</span>
          {trip && <span>· {d.video.partOfTrip}: <Link href={href(lang, `/creator/${c.id}?trip=${trip.id}`)}>{tr(trip.name, lang)}</Link></span>}
          {v.publishedAt && !v.sample && <span>· {fmt(d.video.published, { date: dateFmt(v.publishedAt, lang) })}</span>}
          {v.sample && <SampleTag d={d} />}
        </div>
      </header>
      {stops.length > 0
        ? <VideoRoute d={d} youtubeVideoId={v.youtubeVideoId} durationSec={v.durationSec} stops={stops} initialT={initialT} tint={c.tint} title={v.title} area={area} videoId={v.id} creatorId={v.creatorId} />
        : <p className="text-muted">—</p>}
      <p className="text-[13px] text-muted">{d.video.checked}</p>
    </main>
  );
}
