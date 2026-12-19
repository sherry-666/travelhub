import 'server-only';
import { getCity, getCreator, getPoiCreatorCount, getRoute } from './data';
import { href, tr } from './i18n';
import { rankPlaces, uniquePlaces } from './places';
import { isApprox, tagsOf } from './tags';
import type { Locale, Video } from './types';
import { thumbPoints, type VideoCardData } from './view';

/** A video's distinct places (POIs), in the order each first appears in the video. */
export function videoPlaces(videoId: string) {
  const route = getRoute(videoId);
  return uniquePlaces(route).map((e) => e.first.poi);
}

export function videoCard(v: Video, l: Locale): VideoCardData {
  const c = getCreator(v.creatorId)!;
  const places = videoPlaces(v.id);
  return {
    id: v.id, title: v.title, href: href(l, `/video/${v.id}`), creatorName: c.name, creatorHref: href(l, `/creator/${c.id}`),
    initials: c.initials, tint: c.tint, avatar: c.avatar,
    cityLabel: v.cityIds.map((id) => tr(getCity(id)?.name, l)).join(' · '),
    lang: v.language, durationSec: v.durationSec, placeCount: places.length, publishedAt: v.publishedAt!,
    thumbPts: thumbPoints(places.filter((p) => !isApprox(p))), youtubeVideoId: v.youtubeVideoId, sample: !!v.sample,
    tags: tagsOf(places),
    cityId: v.cityIds[0], creatorId: v.creatorId,
  };
}

export type FeaturedPlace = { id: string; name: string; href: string };

/** The video's most representative places (real POIs only), best first. */
export function featuredPlaces(videoId: string, l: Locale, max = 3): FeaturedPlace[] {
  return rankPlaces(videoPlaces(videoId), getPoiCreatorCount).slice(0, max)
    .map((p) => ({ id: p.id, name: tr(p.name, l), href: href(l, `/sight/${p.id}`) }));
}
