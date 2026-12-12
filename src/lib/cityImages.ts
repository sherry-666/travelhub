import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import imagesJson from '../../data/seed/city_images.json';

// One free-licence photo per city, from Wikimedia Commons.
// scripts/fetch-city-images.mjs downloads them to public/cities/ before the build.
export interface CityImage {
  file: string;     // Commons file name, e.g. "File:Lujiazui from The Bund.jpg"
  artist: string;   // author as Commons credits them
  licence: string;  // e.g. "CC BY-SA 4.0", "CC0"
  shows?: string;   // what the photo shows, in English
}

const images = imagesJson as Record<string, CityImage>;

export const commonsPage = (img: CityImage) =>
  `https://commons.wikimedia.org/wiki/${encodeURIComponent(img.file.replace(/ /g, '_')).replace(/%3A/g, ':')}`;

export function licenceUrl(licence: string): string | undefined {
  if (/^CC0/i.test(licence)) return 'https://creativecommons.org/publicdomain/zero/1.0/';
  const m = licence.match(/^CC (BY(?:-SA)?) ([0-9.]+)/i);
  return m ? `https://creativecommons.org/licenses/${m[1].toLowerCase()}/${m[2]}/` : undefined;
}

/** The city's photo, only when its file was downloaded at build time. */
export function getCityImage(cityId: string): (CityImage & { src: string; page: string }) | undefined {
  const img = images[cityId];
  if (!img) return undefined;
  if (!fs.existsSync(path.join(process.cwd(), 'public', 'cities', `${cityId}.jpg`))) return undefined;
  return { ...img, src: `/cities/${cityId}.jpg`, page: commonsPage(img) };
}

export const allCityImages = () => Object.entries(images);
