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
export const allTripPhotos = () => getTripPhotoInfos().filter(downloaded).map((p) => ({ ...p, page: commonsPage(p) }));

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
export const allTripMusic = () => getTripMusicInfos().filter((m) => musicFile(m)).map((m) => ({ ...m, page: commonsPage(m) }));
