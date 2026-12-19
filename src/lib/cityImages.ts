import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { getCityImageInfo, getCityImageInfos, getPoiImageInfo } from './data';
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

/** The city's photo, only when its file was downloaded at build time. */
export function getCityImage(cityId: string): (CityImage & { src: string; page: string }) | undefined {
  const img = getCityImageInfo(cityId);
  if (!img) return undefined;
  if (!fs.existsSync(path.join(process.cwd(), 'public', 'cities', `${cityId}.jpg`))) return undefined;
  return { ...img, src: `/cities/${cityId}.jpg`, page: commonsPage(img) };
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
