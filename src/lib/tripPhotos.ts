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
    footage: [15911231, 14499409, 39455293, 39455296, 8094305, 7361121, 15911226, 15911233, 39516329, 41165816, 31776600].map((n) => `https://www.pexels.com/video/${n}/`),
    music: 'Mureka',
  },
  chongqing: {
    footage: [41483093, 38906655, 39718215, 35452779, 36323516, 35693786, 35510473, 35636021, 39746189, 39731930, 36323522].map((n) => `https://www.pexels.com/video/${n}/`),
    music: 'Mureka',
  },
  yunnan: {
    footage: [
      ...[36117621, 39894903, 40442540, 41656528, 41120103, 40793637].map((n) => `https://www.pexels.com/video/${n}/`),
      'https://commons.wikimedia.org/wiki/File:%E5%91%8A%E5%BA%84%E8%A5%BF%E5%8F%8C%E6%99%AF_2026-04-02_12.jpg',
      'https://pixabay.com/videos/china-yunnan-sea-of-clouds-rural-270153/',
      'https://pixabay.com/videos/pagoda-three-pagodas-dali-yunnan-377456/',
    ],
    music: 'Mureka',
    attribution: '7: Roller Coaster Philosophy, CC BY 4.0 (cropped and graded)',
  },
  qingdao: {
    footage: [30806444, 30806439, 17138421, 30806366, 38683328, 4752641, 13024528, 41033324, 30806368, 26459397].map((n) => `https://www.pexels.com/video/${n}/`),
    music: 'Mureka',
  },
  'west-sichuan': {
    footage: [
      'https://pixabay.com/videos/landscape-sichuan-341802/',
      ...[38012665, 38994126].map((n) => `https://www.pexels.com/video/${n}/`),
      'https://pixabay.com/videos/waterfall-cascade-lake-turquoise-389840/',
      'https://pixabay.com/videos/hot-pot-sichuan-hot-pot-spicy-broth-50146/',
      'https://pixabay.com/videos/highway-road-suv-driving-mountain-214950/',
      'https://pixabay.com/videos/potala-palace-palace-landmark-tibet-217684/',
      'https://pixabay.com/videos/potala-palace-palace-lhasa-tibet-1564/',
      'https://www.pexels.com/video/13978310/',
    ],
    music: 'Mureka',
  },
  'shenzhen-hk': {
    footage: [35720034, 36837813, 19835645, 20712257, 8354426, 30073057, 40449672, 2856781].map((n) => `https://www.pexels.com/video/${n}/`),
    music: 'Mureka',
  },
  hainan: {
    footage: [1918465, 30947749, 10386782, 35841406, 5636114, 32791236, 8249555, 30203842].map((n) => `https://www.pexels.com/video/${n}/`),
    music: 'Mureka',
  },
  harbin: {
    footage: [35674698, 32436150, 40302999, 37678996, 7299442, 4091546, 35483782, 35922032].map((n) => `https://www.pexels.com/video/${n}/`),
    music: 'Mureka',
  },
  xian: {
    footage: [36926085, 33524757, 35228648, 35018210, 38802950, 41018185, 39142220].map((n) => `https://www.pexels.com/video/${n}/`),
    music: 'Mureka',
  },
  'beijing-tianjin': {
    footage: [
      ...[40155867, 40156140, 40205496, 40137839, 5848629].map((n) => `https://www.pexels.com/video/${n}/`),
      'https://commons.wikimedia.org/wiki/File:Xiaobailou_21351-Tianjin_%2849063235813%29.jpg',
      ...[17138425, 36620856].map((n) => `https://www.pexels.com/video/${n}/`),
    ],
    music: 'Mureka',
    attribution: '6: xiquinhosilva, CC BY 2.0 (cropped and graded)',
  },
  guilin: {
    footage: [
      'https://www.pexels.com/video/38368352/',
      'https://pixabay.com/videos/mountain-fog-xianggong-mountain-207396/',
      'https://pixabay.com/videos/longji-rice-terraces-jinkeng-terraces-205739/',
      'https://pixabay.com/videos/terraces-golden-fields-205742/',
      ...[38368354, 40874791, 38368520].map((n) => `https://www.pexels.com/video/${n}/`),
    ],
    music: 'Mureka',
  },
  zhangjiajie: {
    footage: [
      ...[5996220, 35181387, 28763948, 36742529, 38457333, 13024528, 7934026].map((n) => `https://www.pexels.com/video/${n}/`),
      'https://pixabay.com/videos/mountain-zhangjiajie-china-267749/',
    ],
    music: 'Mureka',
  },
  'xinjiang-dunhuang': {
    footage: [
      ...[28840692, 31103846].map((n) => `https://www.pexels.com/video/${n}/`),
      'https://commons.wikimedia.org/wiki/File:Kashgar_hotel.webm',
      'https://www.pexels.com/video/41319310/',
      'https://commons.wikimedia.org/wiki/File:Summer_Vacation_2007%2C_263%2C_Watchtower_In_The_Morning_Light%2C_Dunhuang%2C_Gansu_Province.jpg',
      'https://commons.wikimedia.org/wiki/File:Western_Wei_Dynasty_in_Feitian,_Cave_285,_konghou_player.jpg',
      'https://www.pexels.com/video/37984605/',
    ],
    music: 'Mureka',
    attribution: '3: China News Service, CC BY 3.0 (excerpt, cropped and graded); 5: The Real Bear, CC BY 2.0 (cropped and graded); 6: Mogao Cave 285 mural, public domain',
  },
  xiamen: {
    footage: [
      'https://commons.wikimedia.org/wiki/File:2018%E5%B9%B4%E7%9A%84%E9%BC%93%E6%B5%AA%E5%B1%BF.jpg',
      ...[35777365, 35527431, 41033324, 8354426, 30346512, 32247891].map((n) => `https://www.pexels.com/video/${n}/`),
    ],
    music: 'Mureka',
    attribution: '1: -森屿-, CC BY 2.5 (cropped and graded)',
  },
  'inner-mongolia': {
    footage: [33341536, 33341537, 4360050, 9466932, 9466935, 15046015, 20413444, 18127092].map((n) => `https://www.pexels.com/video/${n}/`),
    music: 'Mureka',
  },
  'suzhou-hangzhou': {
    footage: [26727896, 26727895, 32790353, 34318622, 40137840, 39778378, 40033232, 39970362].map((n) => `https://www.pexels.com/video/${n}/`),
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
