import type { Metadata } from 'next';
import Link from 'next/link';
import { Heart } from '@/components/account/Heart';
import { videoItem } from '@/components/account/items';
import { notFound } from 'next/navigation';
import { VideoExperience } from '@/components/video/VideoExperience';
import type { VideoArea, VideoClip, VideoPlace } from '@/components/video/types';
import { Avatar, SampleTag } from '@/components/VideoCard';
import { TagIcons } from '@/components/TagIcons';
import { LangTag } from '@/components/LangTag';
import { isApprox, poiTags, tagsOf } from '@/lib/tags';
import { VideoCityLinks } from '@/components/video/VideoCityLinks';
import { DiscoverCity, type DiscoverCityData } from '@/components/video/DiscoverCity';
import { getCity, getCreator, getRoute, getTrip, getVideo, getVideosAtPoi, getVideosByCity, loadData } from '@/lib/data';
import { cityScene, getPoiImage, licenceUrl, ownCityScene } from '@/lib/cityImages';
import { compactSeason, dateFmt, fmt, getDict, href, isLocale, placesLabel, tr } from '@/lib/i18n';
import { uniquePlaces } from '@/lib/places';
import { featuredPlaces } from '@/lib/cards';
import { clip, pageMeta } from '@/lib/seo';
import type { Locale } from '@/lib/types';

// Data comes from MongoDB through an in-memory cache (see src/lib/data.ts).
export const revalidate = 3600;

/** The city page's short season, plus English month ranges joined by "and" ("March–May and
 *  October–November" -> "Mar–May · Oct–Nov") so they fit the small card. Other wording stays as written. */
function cardSeason(value: string, lang: Locale) {
  const short = compactSeason(value);
  if (lang !== 'en') return short;
  const m = '(?:January|February|March|April|May|June|July|August|September|October|November|December)';
  const range = `${m}(?:–| to )${m}`;
  if (!new RegExp(`^${range}(?:(?:, | and )${range})*$`).test(short)) return short;
  return short.split(/, | and /).map((r) => r.replace(new RegExp(`^(${m})(?:–| to )(${m})$`), (_, a: string, b: string) => `${a.slice(0, 3)}–${b.slice(0, 3)}`)).join(' · ');
}

export async function generateMetadata({ params }: PageProps<'/[lang]/video/[id]'>): Promise<Metadata> {
  const { lang, id } = await params;
  await loadData();
  const v = getVideo(id);
  if (!v || !isLocale(lang)) return {};
  const d = getDict(lang);
  const cities = [...new Set(v.cityIds)].map((cid) => tr(getCity(cid)?.name, lang)).filter(Boolean).join(', ');
  const places = featuredPlaces(v.id, lang, 4).map((p) => p.name).join(', ');
  return pageMeta(lang, `/video/${encodeURIComponent(v.id)}`, {
    title: v.title,
    description: clip([
      fmt(d.seo.videoBy, { creator: getCreator(v.creatorId)?.name ?? '', cities }),
      places && fmt(d.seo.videoPlaces, { list: places }),
    ].filter(Boolean).join(' ')),
    type: 'video.other',
    image: v.youtubeVideoId ? { url: `https://i.ytimg.com/vi/${encodeURIComponent(v.youtubeVideoId)}/hqdefault.jpg`, alt: v.title } : undefined,
  });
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

  // One entry per place (POI), in the order it first appears in the video, with every time it
  // appears. This is the video's order, not a travel route.
  const artUsed = new Set<string>();
  const places: VideoPlace[] = uniquePlaces(route).map(({ poiId, first, stops, times }) => {
    const poi = first.poi;
    const photo = getPoiImage(poiId);
    // No photo of the place: the city's own watercolour once per city in this video, labelled as
    // a city illustration, so a city's places never all repeat the same picture.
    let art: VideoPlace['art'];
    if (!photo && !artUsed.has(poi.cityId)) {
      const src = ownCityScene(poi.cityId);
      if (src) { art = { src }; artUsed.add(poi.cityId); }
    }
    // Creators who feature this place anywhere on the site (deduplicated), this video's creator first.
    const ids = [...new Set([v.creatorId, ...getVideosAtPoi(poiId).map((x) => x.video.creatorId)])];
    const faces = ids.map((cid) => getCreator(cid)).filter((x) => !!x).slice(0, 3)
      .map((x) => ({ id: x.id, name: x.name, initials: x.initials, tint: x.tint, avatar: x.avatar }));
    return {
      poiId, name: tr(poi.name, lang), zh: poi.zh, cityId: poi.cityId,
      cityName: tr(getCity(poi.cityId)?.name, lang), typeLabel: d.poiTypes[poi.type] ?? d.poiTypes.other, tags: poiTags(poi),
      sightHref: href(lang, `/sight/${poiId}`),
      text: stops.map((s) => tr(s.note, lang)).find(Boolean) || tr(poi.summary, lang),
      times, approx: isApprox(poi), lng: poi.lng, lat: poi.lat,
      photo: photo && { src: photo.src, alt: photo.shows ?? '', artist: photo.artist, licence: photo.licence, page: photo.page, licenceUrl: licenceUrl(photo.licence) },
      art,
      creators: { count: ids.length, faces },
    };
  });
  // Chapter markers: every stop with a real start time (never an invented 00:00), in time order.
  const clips: VideoClip[] = route
    .filter((s) => typeof s.startSec === 'number' && s.startSec >= 0)
    .map((s) => ({ poiId: s.poiId, sec: s.startSec as number }))
    .sort((a, b) => a.sec - b.sec)
    .filter((c, i, all) => i === 0 || !(all[i - 1].sec === c.sec && all[i - 1].poiId === c.poiId));
  // One soft marker per city whose places have no exact spot (a video can cross several cities).
  const areas: VideoArea[] = [...new Set(places.filter((p) => p.approx).map((p) => p.cityId))]
    .map((cid) => getCity(cid)).filter((x) => !!x)
    .map((city) => ({ cityId: city.id, name: tr(city.name, lang), lng: city.lng, lat: city.lat }));
  const tags = tagsOf(route.map((s) => s.poi));

  // The video's cities, once each, in the video's own order: separate destinations, not a route.
  const cities = [...new Set(v.cityIds)].map((cid) => getCity(cid)).filter((x) => !!x);
  const cityLinks = cities.map((city) => ({ id: city.id, zh: city.zh, name: tr(city.name, lang), href: href(lang, `/city/${city.id}`) }));
  const discover: DiscoverCityData[] = cities.map((city) => {
    // Same counts as the city page: its published videos (newest first) and their creators, each once.
    const cityVideos = getVideosByCity(city.id);
    const creatorIds = [...new Set(cityVideos.map((x) => x.creatorId))];
    const name = tr(city.name, lang);
    return {
      id: city.id, zh: city.zh, name, seal: city.seal, href: href(lang, `/city/${city.id}`),
      videosHref: href(lang, `/city/${city.id}#routes-h`),
      tagline: tr(city.tagline, lang), scene: cityScene(city.id),
      bestTime: city.bestTime?.en ? cardSeason(tr(city.bestTime, lang), lang) : '',
      days: city.daysSuggested ? fmt(d.common.daysValue, { n: city.daysSuggested }) : '',
      creators: creatorIds.length, videos: new Set(cityVideos.map((x) => x.id)).size,
      faces: creatorIds.map((cid) => getCreator(cid)).filter((x) => !!x).slice(0, 4)
        .map((x) => ({ id: x.id, name: x.name, initials: x.initials, tint: x.tint, avatar: x.avatar, href: href(lang, `/creator/${x.id}`) })),
    };
  });

  const header = (
    <header className="flex flex-col gap-2">
      <div className="flex items-start justify-between gap-2">
        <h1 className="font-serif text-[26px] sm:text-[30px] leading-[1.12] wrap-anywhere">{v.title}</h1>
        <Heart item={videoItem(v.id, v.cityIds[0], v.creatorId)} label={v.title} className="-mr-2 shrink-0" />
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[14px] text-muted">
        <Link href={href(lang, `/creator/${c.id}`)} className="flex items-center gap-2 no-underline text-ink font-semibold hover:underline">
          <Avatar initials={c.initials} tint={c.tint} src={c.avatar} size={30} />{c.name}
        </Link>
        <LangTag lang={v.language} d={d} className="bg-line-soft text-cobalt" />
        {tags.length > 0 && <TagIcons tags={tags} labels={d.tags} size={22} />}
        {v.sample && <SampleTag d={d} />}
      </div>
      <p className="text-[14px] text-muted">
        {[placesLabel(d, places.length), v.publishedAt && !v.sample ? dateFmt(v.publishedAt, lang) : ''].filter(Boolean).join(' · ')}
        {trip && <> · {d.video.partOfTrip}: <Link href={href(lang, `/creator/${c.id}?trip=${trip.id}`)}>{tr(trip.name, lang)}</Link></>}
      </p>
      <VideoCityLinks cities={cityLinks} label={d.video.cityLinks} />
    </header>
  );

  return (
    <main className="max-w-[1320px] mx-auto px-4 sm:px-6 pt-4 pb-10 sm:pt-6 flex flex-col gap-3">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <Link href={href(lang, '/destinations')}>{d.nav.destinations}</Link> / {v.cityIds.map((cid, i) => (
          <span key={cid}>{i > 0 && ' · '}<Link href={href(lang, `/city/${cid}`)}>{tr(getCity(cid)?.name, lang)}</Link></span>
        ))}
      </nav>
      <VideoExperience d={d} youtubeVideoId={v.youtubeVideoId} durationSec={v.durationSec} initialT={initialT} title={v.title}
        header={header} places={places} clips={clips} areas={areas} videoId={v.id} creatorId={v.creatorId}
        sampleNote={v.sample ? d.video.samplePlayerNote : undefined} />
      {places.length > 0 && <p className="text-[13px] text-muted mt-4">{d.video.checked}</p>}
      <DiscoverCity d={d} cities={discover} />
    </main>
  );
}
