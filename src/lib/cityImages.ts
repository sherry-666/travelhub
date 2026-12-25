import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { getCityImageInfo, getCityImageInfos, getPoiImageInfo } from './data';
import provinceNames from './provinceNames.json';
import provincePhotos from './provincePhotos.json';
import type { CityImage } from './types';

// One free-licence photo per city, from Wikimedia Commons (MongoDB collection city_images).
// scripts/fetch-city-images.mjs downloads them to public/cities/ before the build.
export type { CityImage };
export const commonsPage = (img: { file: string }) =>
  `https://commons.wikimedia.org/wiki/${encodeURIComponent(img.file.replace(/ /g, '_')).replace(/%3A/g, ':')}`;

export function licenceUrl(licence: string): string | undefined {
  if (/^CC0/i.test(licence)) return 'https://creativecommons.org/publicdomain/zero/1.0/';
  const m = licence.match(/^CC (BY(?:-SA)?) ([0-9.]+)/i);
  return m ? `https://creativecommons.org/licenses/${m[1].toLowerCase()}/${m[2]}/` : undefined;
}

/**
 * A photo ready to show. `small` is a 560px copy for cards. `source` is set when it isn't from Wikimedia
 * Commons, and `position` (CSS object-position) when the middle isn't the part to keep in a wide frame.
 */
export type CityPhoto = CityImage & { src: string; small: string; page: string; source?: string; position?: string };

const inPublic = (src: string) => fs.existsSync(path.join(process.cwd(), 'public', src));

/** The small copy that scripts/fetch-city-images.mjs makes before the build, or the photo itself without one. */
function smallCopy(src: string) {
  const small = `/small${src.replace(/\.\w+$/, '.webp')}`;
  return inPublic(small) ? small : src;
}

// Cities without a photo of their own that a photo already on this site shows. Only add a city after
// looking at the picture: it must be that city, not just the same province.
const IN_PROVINCE_PHOTO: Record<string, keyof typeof provincePhotos> = {
  aba: 'sichuan', anshun: 'guizhou', changbaishan: 'jilin', chengde: 'hebei', dalian: 'liaoning', guangzhou: 'guangdong',
  guilin: 'guangxi', harbin: 'heilongjiang', 'hong-kong': 'hong-kong', huangshan: 'anhui', hulunbuir: 'inner-mongolia',
  lhasa: 'tibet', luoyang: 'henan', macau: 'macau', sanya: 'hainan', suzhou: 'jiangsu', taian: 'shandong', tianjin: 'tianjin',
  weinan: 'shaanxi', zhangjiajie: 'hunan', zhangye: 'gansu', zhongwei: 'ningxia',
};
/** Creator covers that show a city (public/creators/covers/sources.txt). */
const IN_COVER: Record<string, { page: string; shows: string }> = {
  xian: { page: 'https://www.pexels.com/video/39142340/', shows: 'Bell Tower of Xi’an at night' },
  qingdao: { page: 'https://www.pexels.com/video/26459397/', shows: 'Red roofs and the bay in Qingdao' },
};
/** Where the subject is in some of these, from the top (0) to the bottom (100). */
const SUBJECT_AT: Record<string, number> = {
  chengde: 30, guangzhou: 45, guilin: 82, lhasa: 6, macau: 10, qingdao: 15, sanya: 68, taian: 14, tianjin: 38, weinan: 16, xian: 2,
};

/** The city's own photo when its file was downloaded at build time, or a photo of it from elsewhere on the site. */
export function getCityImage(cityId: string): CityPhoto | undefined {
  const img = getCityImageInfo(cityId);
  const src = `/cities/${cityId}.jpg`;
  if (img && inPublic(src)) return { ...img, src, small: smallCopy(src), page: commonsPage(img) };
  const position = Object.hasOwn(SUBJECT_AT, cityId) ? `50% ${SUBJECT_AT[cityId]}%` : undefined;
  if (Object.hasOwn(IN_PROVINCE_PHOTO, cityId)) {
    const province = IN_PROVINCE_PHOTO[cityId];
    const photo = provincePhotos[province];
    const shared = `/provinces/${province}.webp`;
    return { ...photo, id: cityId, shows: provinceNames[province].place.en, src: shared, small: smallCopy(shared), page: commonsPage(photo), position };
  }
  if (Object.hasOwn(IN_COVER, cityId)) {
    const shared = `/creators/covers/${cityId}.webp`;
    return { ...IN_COVER[cityId], id: cityId, file: shared, artist: '', licence: '', source: 'Pexels', src: shared, small: smallCopy(shared), position };
  }
}

export const allCityImages = (): [string, CityImage][] => getCityImageInfos().map((img) => [img.id, img]);

/** Decorative watercolour for the city introduction. */
export function cityScene(cityId: string) {
  const available = /^[a-z0-9-]+$/.test(cityId) &&
    fs.existsSync(path.join(process.cwd(), 'public', 'city-scenes', `${cityId}.webp`));
  return `/city-scenes/${available ? cityId : 'scenic'}.webp`;
}

/** The place's own photo (collection poi_images), only when its file was downloaded at build time. */
export function getPoiImage(poiId: string): (CityImage & { src: string; page: string }) | undefined {
  const img = getPoiImageInfo(poiId);
  if (!img || !/^[a-z0-9-]+$/.test(poiId)) return undefined;
  if (!fs.existsSync(path.join(process.cwd(), 'public', 'places', `${poiId}.jpg`))) return undefined;
  return { ...img, src: `/places/${poiId}.jpg`, page: commonsPage(img) };
}

/** The city's watercolour, only when the city has its own (not the generic scene). */
export function ownCityScene(cityId: string): string | undefined {
  const ok = /^[a-z0-9-]+$/.test(cityId) && fs.existsSync(path.join(process.cwd(), 'public', 'city-scenes', `${cityId}.webp`));
  return ok ? `/city-scenes/${cityId}.webp` : undefined;
}
