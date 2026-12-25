import 'server-only';
import { getCities, getCreators, getPois, getVideos, getVideosAtPoi, getVideosByCity, getVideosByCreator } from './data';
import { tr } from './i18n';
import PROVINCES from './provinceNames.json';
import { plain, type SearchData } from './search';
import type { City, I18nText, Locale } from './types';

/** Spellings people still type that the data doesn't have. By city or province id. */
const ALSO: Record<string, string[]> = {
  beijing: ['Peking'], chongqing: ['Chungking'], guangzhou: ['Canton'], macau: ['Macao'], nanjing: ['Nanking'],
  qingdao: ['Tsingtao'], tianjin: ['Tientsin'], xiamen: ['Amoy'], kashgar: ['Kashi'], tibet: ['Xizang'], garze: ['Ganzi'],
};

/** Every name of a thing once, the one this page shows first. */
export function allNames(lang: Locale, text: I18nText, more: (string | undefined)[]) {
  const all = new Map<string, string>();
  for (const name of [tr(text, lang), text.en, text.es, text.fr, ...more]) {
    if (name && !all.has(plain(name))) all.set(plain(name), name);
  }
  return [...all.values()];
}

export const cityNames = (lang: Locale, c: City) => allNames(lang, c.name, [c.zh, ...(ALSO[c.id] ?? [])]);

export function provinceNames(lang: Locale, id: string) {
  const p = (PROVINCES as Record<string, I18nText & { zh: string }>)[id];
  return p ? allNames(lang, p, [p.zh, ...(ALSO[id] ?? [])]) : [];
}

/** The data the search page downloads. Every language and the Chinese name are in it, so "熊猫", "panda" and "pandas" all work. */
export function buildSearchData(lang: Locale): SearchData {
  const provinces = Object.keys(PROVINCES);
  const cities = getCities();
  const creators = getCreators();
  const provinceAt = new Map(provinces.map((id, i) => [id, i]));
  const cityAt = new Map(cities.map((c, i) => [c.id, i]));
  const creatorAt = new Map(creators.map((c, i) => [c.id, i]));
  return {
    provinces: provinces.map((id) => provinceNames(lang, id)),
    cities: cities.map((c) => [
      c.id, cityNames(lang, c), tr(c.tagline, lang), provinceAt.get(c.provinceId) ?? -1, getVideosByCity(c.id).length,
    ]),
    places: getPois().map((p) => [
      p.id, allNames(lang, p.name, [p.zh, ...p.aliases]), cityAt.get(p.cityId) ?? -1, new Set(getVideosAtPoi(p.id).map((x) => x.video.id)).size,
    ]),
    creators: creators.map((c) => [c.id, c.name, c.bio, getVideosByCreator(c.id).length]),
    videos: getVideos().map((v) => [v.id, v.title, creatorAt.get(v.creatorId) ?? -1, v.cityIds.flatMap((id) => cityAt.get(id) ?? [])]),
  };
}
