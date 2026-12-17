import 'server-only';
import { getCity, getCreator, getRoute } from './data';
import { href, tr } from './i18n';
import { tagsOf } from './tags';
import type { Locale, Video } from './types';
import { thumbPoints, type VideoCardData } from './view';

export function videoCard(v: Video, l: Locale): VideoCardData {
  const c = getCreator(v.creatorId)!;
  const route = getRoute(v.id);
  return {
    id: v.id, title: v.title, href: href(l, `/video/${v.id}`), creatorName: c.name, creatorHref: href(l, `/creator/${c.id}`),
    initials: c.initials, tint: c.tint, avatar: c.avatar,
    cityLabel: v.cityIds.map((id) => tr(getCity(id)?.name, l)).join(' · '),
    lang: v.language, durationSec: v.durationSec, stopCount: route.length, publishedAt: v.publishedAt!,
    thumbPts: thumbPoints(route.map((s) => s.poi)), youtubeVideoId: v.youtubeVideoId, sample: !!v.sample,
    tags: tagsOf(route.map((s) => s.poi)),
    cityId: v.cityIds[0], creatorId: v.creatorId,
  };
}
