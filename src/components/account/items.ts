// Saved-item shapes built in the browser. The server checks each one again against the site's data.
import { momentId } from '@/lib/trip';
import type { Item } from './AccountProvider';

export const cityItem = (id: string): Item => ({ type: 'city', id, cityId: id });
export const placeItem = (id: string, cityId: string): Item => ({ type: 'place', id, cityId });
export const creatorItem = (id: string): Item => ({ type: 'creator', id, cityId: '', creatorId: id });
export const videoItem = (id: string, cityId: string | null | undefined, creatorId: string): Item =>
  ({ type: 'video', id, cityId: cityId ?? '', videoId: id, creatorId });
export const momentItem = (videoId: string, sec: number, cityId: string | null | undefined, creatorId: string, poiId?: string | null): Item => {
  const s = Math.max(0, Math.floor(sec));
  return { type: 'moment', id: momentId(videoId, s), cityId: cityId ?? '', videoId, creatorId, sec: s, ...(poiId ? { poiId } : {}) };
};
