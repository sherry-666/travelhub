import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { getTripMusicInfos, getTripPhotoInfos } from './data';
import { commonsPage } from './cityImages';
import type { TripMusic, TripPhoto } from './types';

// Four real photos per quiz trip (Wikimedia Commons, MongoDB collection trip_photos), played as a
// 10-second clip when a result card is revealed. scripts/fetch-city-images.mjs downloads them
// to public/trips/<id>.jpg before the build; a photo that didn't download is left out.

import type { TripClips, TripMusicMap } from '@/components/TripClip';

const hasVideo = (trip: string) => fs.existsSync(path.join(process.cwd(), 'public', 'clips', `${trip}.mp4`));
const downloaded = (p: TripPhoto) => fs.existsSync(path.join(process.cwd(), 'public', 'trips', `${p.id}.jpg`));

export function getTripClips(): TripClips {
  const out: TripClips = {};
  for (const p of getTripPhotoInfos()) {
    if (!downloaded(p)) continue;
    (out[p.trip] ??= []).push({ src: `/trips/${p.id}.jpg`, shows: p.shows ?? '' });
  }
  return out;
}

/** Every trip photo that is on the site, with its Commons page, for the credits page. */
export const allTripPhotos = () => getTripPhotoInfos().filter((p) => downloaded(p) && !hasVideo(p.trip)).map((p) => ({ ...p, page: commonsPage(p) }));

// One piece of local music per trip (collection trip_music), downloaded to public/music/: either a
// 12-second excerpt cut at build time (<trip>.clip.mp3, starts at 0) or the whole recording
// (<trip>.<ext>, started at the record's `start` second).
const musicDir = () => path.join(process.cwd(), 'public', 'music');
function musicFile(m: TripMusic): { src: string; start: number } | undefined {
  let files: string[];
  try { files = fs.readdirSync(musicDir()); } catch { return undefined; }
  if (files.includes(`${m.id}.clip.mp3`)) return { src: `/music/${m.id}.clip.mp3`, start: 0 };
  const whole = files.find((f) => f.startsWith(`${m.id}.`) && !f.includes('.clip.'));
  return whole ? { src: `/music/${whole}`, start: m.start ?? 0 } : undefined;
}

export function getTripMusic(): TripMusicMap {
  const out: TripMusicMap = {};
  for (const m of getTripMusicInfos()) {
    const f = musicFile(m);
    if (f) out[m.trip] = { ...f, shows: m.shows ?? '' };
  }
  return out;
}

/** Every trip's music that is on the site, with its Commons page, for the credits page. */
export const allTripMusic = () => getTripMusicInfos().filter((m) => musicFile(m) && !hasVideo(m.trip)).map((m) => ({ ...m, page: commonsPage(m) }));

// Trips whose Reveal plays a real video clip instead of the photo slideshow: public/clips/<trip>.mp4
// (portrait 720x1280, sound included). The footage and music behind each one, for the credits page.
export const TRIP_VIDEO_SOURCES: Record<string, { footage: string[]; music: string; attribution?: string }> = {
  shanghai: {
    footage: [16032126, 15911231, 15911226, 18803234, 15911233, 15911227].map((n) => `https://www.pexels.com/video/${n}/`),
    music: 'Mureka',
  },
  chongqing: {
    footage: [41483093, 35452779, 35693786, 36323522, 32036078].map((n) => `https://www.pexels.com/video/${n}/`),
    music: 'Mureka',
  },
  yunnan: {
    footage: [36117621, 39894903, 41656528, 41120103, 39288259, 36591534].map((n) => `https://www.pexels.com/video/${n}/`),
    music: 'Mureka',
  },
  qingdao: {
    footage: [30806444, 30806364, 30806439, 17138421, 30806366, 26459397].map((n) => `https://www.pexels.com/video/${n}/`),
    music: 'Mureka',
  },
  'west-sichuan': {
    footage: [
      ...[39727541, 38012665, 38994126].map((n) => `https://www.pexels.com/video/${n}/`),
      'https://pixabay.com/videos/potala-palace-palace-landmark-tibet-217684/',
      ...[13978901, 13978310].map((n) => `https://www.pexels.com/video/${n}/`),
    ],
    music: 'Mureka',
  },
  'shenzhen-hk': {
    footage: [35987652, 36837813, 30073057, 31946278, 5396816].map((n) => `https://www.pexels.com/video/${n}/`),
    music: 'Mureka',
  },
  hainan: {
    footage: [30947749, 27393870, 5636114, 35656655, 30203842, 35841406, 28278385].map((n) => `https://www.pexels.com/video/${n}/`),
    music: 'Mureka',
  },
  harbin: {
    footage: [35483782, 4091546, 35922032, 40302999, 35674698, 36326784, 35922031].map((n) => `https://www.pexels.com/video/${n}/`),
    music: 'Mureka',
  },
  xian: {
    footage: [39142340, 33524757, 35228648, 36926085, 35018210, 36926090].map((n) => `https://www.pexels.com/video/${n}/`),
    music: 'Mureka',
  },
  'beijing-tianjin': {
    footage: [40155867, 40156140, 40205496, 32904874, 35548691, 17138425, 35834780].map((n) => `https://www.pexels.com/video/${n}/`),
    music: 'Mureka',
  },
  guilin: {
    footage: [
      'https://www.pexels.com/video/38517105/',
      'https://pixabay.com/videos/mountain-fog-xianggong-mountain-207396/',
      'https://pixabay.com/videos/longji-rice-terraces-jinkeng-terraces-205739/',
      'https://www.pexels.com/video/38368345/',
      'https://pixabay.com/videos/mountains-river-village-guilin-206371/',
      'https://pixabay.com/videos/terraces-golden-fields-205742/',
      'https://www.pexels.com/video/38368342/',
    ],
    music: 'Mureka',
  },
  zhangjiajie: {
    footage: [
      'https://commons.wikimedia.org/wiki/File:2019%E5%B9%B41%E6%9C%883%E6%97%A5_%E5%BC%A0%E5%AE%B6%E7%95%8C%E9%9B%AA%E5%90%8E%E9%9B%BE%E5%87%87%E4%BA%91%E6%B5%B7%E6%9C%A6%E8%83%A7%E5%A6%82%E4%BB%99%E5%A2%83.webm',
      ...[36742529, 38457333].map((n) => `https://www.pexels.com/video/${n}/`),
      'https://pixabay.com/videos/mountains-zhangjiajie-travel-267749/',
    ],
    music: 'Mureka',
    attribution: '1, 2, 3, 6: China News Service, CC BY 3.0',
  },
  'xinjiang-dunhuang': {
    footage: [
      ...[37984605, 28840692, 31103846].map((n) => `https://www.pexels.com/video/${n}/`),
      'https://commons.wikimedia.org/wiki/File:Kashgar_hotel.webm',
      'https://www.pexels.com/video/35979137/',
      'https://commons.wikimedia.org/wiki/File:Western_Wei_Dynasty_in_Feitian,_Cave_285,_konghou_player.jpg',
      'https://www.pexels.com/video/37984549/',
    ],
    music: 'Mureka',
    attribution: '4: China News Service, CC BY 3.0; 6: Mogao Cave 285 mural, public domain',
  },
  xiamen: {
    footage: [27393870, 35777365, 32247891, 35527431, 30346512, 35514415].map((n) => `https://www.pexels.com/video/${n}/`),
    music: 'Mureka',
  },
  'inner-mongolia': {
    footage: [
      'https://www.pexels.com/video/33341536/',
      'https://commons.wikimedia.org/wiki/File:%E9%A2%9D%E5%B0%94%E5%8F%A4%E7%BA%B3_%E5%AE%A4%E9%9F%A6%E9%95%87%E7%95%8C%E6%B2%B3%E6%97%81%E8%8D%89%E5%9D%AA%E4%B8%8A%E5%A5%94%E9%A9%B0%E7%9A%84%E9%A9%AC.webm',
      ...[4360050, 9466932, 20413444, 18127092].map((n) => `https://www.pexels.com/video/${n}/`),
    ],
    music: 'Mureka',
    attribution: '2: Liuxingy, CC BY-SA 4.0',
  },
  'suzhou-hangzhou': {
    footage: [26727896, 30931843, 32790353, 34318622, 40033232, 40034067, 35214755].map((n) => `https://www.pexels.com/video/${n}/`),
    music: 'Mureka',
  },
};

/** Quiz trip id → its video clip, for trips that have one. */
export function getTripVideos(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const trip of Object.keys(TRIP_VIDEO_SOURCES)) if (hasVideo(trip)) out[trip] = `/clips/${trip}.mp4`;
  return out;
}
/** Trips with a video clip on the site, with where its footage and music came from. */
export const allTripVideos = () => Object.entries(TRIP_VIDEO_SOURCES).filter(([trip]) => hasVideo(trip)).map(([trip, v]) => ({ trip, ...v }));
