// Small view-model helpers shared by server pages and client components.
import type { Tag, VideoLang } from './types';

export type VideoCardData = {
  id: string; title: string; href: string; creatorName: string; creatorHref: string; initials: string; tint: string; avatar?: string;
  cityLabel: string; lang: VideoLang; durationSec: number;
  /** Distinct places (POIs) in the video; a place seen twice counts once. */
  placeCount: number; publishedAt: string;
  thumbPts: string; youtubeVideoId: string | null; sample: boolean; tags: Tag[];
  /** For the save heart: the video's first city and its creator. */
  cityId?: string; creatorId?: string;
};

/** Normalise place coordinates into a 160×90 box for the thumbnail's place dots (no route line). */
export function thumbPoints(coords: { lng: number; lat: number }[]) {
  if (!coords.length) return '';
  const xs = coords.map((c) => c.lng), ys = coords.map((c) => c.lat);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const w = x1 - x0 || 1, h = y1 - y0 || 1;
  const s = Math.min(120 / w, 56 / h);
  const ox = (160 - w * s) / 2, oy = (90 - h * s) / 2;
  return coords.map((c) => `${(ox + (c.lng - x0) * s).toFixed(1)},${(oy + (y1 - c.lat) * s).toFixed(1)}`).join(' ');
}
