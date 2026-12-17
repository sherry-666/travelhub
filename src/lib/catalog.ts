import 'server-only';
import { getCities, getCreators, getPois, getVideos } from './data';
import { getCityImage } from './cityImages';
import { cityScene } from './creatorProfiles';
import { tr } from './i18n';
import { poiTags } from './tags';
import type { Locale } from './types';
import type { Catalog } from './catalogTypes';
import PROVINCES from './provinceNames.json';

const PROV = PROVINCES as Record<string, { zh: string; en: string; es?: string; fr?: string }>;
const FOOD_TYPES = new Set(['restaurant', 'cafe', 'market', 'food-street']);

/** Public cities, places, videos and creators for the account pages. Call after loadData(). */
export function buildCatalog(lang: Locale): Catalog {
  const videos = getVideos();
  const perCreator = new Map<string, number>();
  for (const v of videos) perCreator.set(v.creatorId, (perCreator.get(v.creatorId) ?? 0) + 1);
  return {
    cities: getCities().map((c) => ({
      id: c.id, name: tr(c.name, lang), zh: c.zh, seal: c.seal, tint: c.tint, prov: c.provinceId, lng: c.lng, lat: c.lat,
      img: getCityImage(c.id)?.src ?? cityScene(c.id) ?? null,
    })),
    places: getPois().map((p) => ({
      id: p.id, name: tr(p.name, lang), zh: p.zh, city: p.cityId, tags: poiTags(p), food: FOOD_TYPES.has(p.type) || (poiTags(p)[0] === 'food'),
    })),
    videos: videos.map((v) => ({ id: v.id, title: v.title, creator: v.creatorId, city: v.cityIds[0] ?? null, dur: v.durationSec, yt: v.youtubeVideoId })),
    creators: getCreators().map((c) => ({ id: c.id, name: c.name, avatar: c.avatar ?? null, initials: c.initials, tint: c.tint, n: perCreator.get(c.id) ?? 0 })),
    provinces: Object.fromEntries(Object.entries(PROV).map(([id, p]) => [id, p[lang] ?? p.en])),
  };
}
