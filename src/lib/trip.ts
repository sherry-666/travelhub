// Saved items ("My China Trip") and travel footprint ("My Footprint"): shapes and rules shared by
// the browser (guests keep this in localStorage) and the server (signed-in users, MongoDB).
// Both sides run the same rules below, so a guest's list and a signed-in list behave alike.

export const TARGET_TYPES = ['city', 'place', 'video', 'creator', 'moment'] as const;
export type TargetType = (typeof TARGET_TYPES)[number];

/** One saved item. For a moment, id is "<videoId>@<second>". */
export type Fav = {
  type: TargetType; id: string; cityId: string; at: number;
  videoId?: string; creatorId?: string; poiId?: string; sec?: number;
};
export type FpStatus = 'want' | 'been' | 'none';
/** One city on the footprint map. */
export type Fp = {
  cityId: string; status: FpStatus; fav: boolean; at: number;
  /** "YYYY-MM" or "YYYY-MM-DD", optional, private. */
  visitedAt?: string | null;
  /** Private note, never shown on shared posters. */
  note?: string | null;
  /** When the city's stamp was first unlocked. Kept when Been is removed, so it unlocks only once. */
  stampAt?: number | null;
};
export type TripState = { favs: Fav[]; fps: Fp[] };
export const EMPTY: TripState = { favs: [], fps: [] };

export const MAX_FAVS = 2000;
export const MAX_NOTE = 500;
export const momentId = (videoId: string, sec: number) => `${videoId}@${Math.max(0, Math.floor(sec))}`;
export const favKey = (f: Pick<Fav, 'type' | 'id'>) => `${f.type}:${f.id}`;
export const isSaved = (s: TripState, type: TargetType, id: string) => s.favs.some((f) => f.type === type && f.id === id);
export const fpOf = (s: TripState, cityId: string): Fp | undefined => s.fps.find((f) => f.cityId === cityId);
export const isBeen = (s: TripState, cityId: string) => fpOf(s, cityId)?.status === 'been';
/** Want to go = the city is saved and not marked Been there. */
export const isWant = (s: TripState, cityId: string) => isSaved(s, 'city', cityId) && !isBeen(s, cityId);

const putFp = (s: TripState, fp: Fp): TripState => ({ ...s, fps: [...s.fps.filter((f) => f.cityId !== fp.cityId), fp] });
const baseFp = (s: TripState, cityId: string, now: number): Fp => fpOf(s, cityId) ?? { cityId, status: 'none', fav: false, at: now };

/** Save or unsave an item. Saving a city puts it on the map as Want to go (unless it is Been there);
 *  unsaving never removes Been there. Saving a place or a video never marks its city as Been. */
export function setSaved(s: TripState, item: Omit<Fav, 'at'>, on: boolean, now = Date.now()): TripState {
  const has = isSaved(s, item.type, item.id);
  if (on === has) return s;
  let next: TripState = on
    ? { ...s, favs: [...s.favs, { ...item, at: now }] }
    : { ...s, favs: s.favs.filter((f) => !(f.type === item.type && f.id === item.id)) };
  if (item.type === 'city') {
    const fp = baseFp(next, item.id, now);
    if (on && fp.status !== 'been') next = putFp(next, { ...fp, status: 'want', at: now });
    if (!on && fp.status === 'want') next = putFp(next, { ...fp, status: 'none', at: now });
  }
  return next;
}

export type FpPatch = { want?: boolean; been?: boolean; fav?: boolean; visitedAt?: string | null; note?: string | null };

/** Change a city's footprint. Want to go and Been there exclude each other; Favourite goes with either.
 *  Returns whether this call unlocked the city's stamp for the first time. */
export function setFootprint(s: TripState, cityId: string, p: FpPatch, now = Date.now()): { state: TripState; newStamp: boolean } {
  let next = s;
  let newStamp = false;
  if (p.want === true) {
    next = setSaved(next, { type: 'city', id: cityId, cityId }, true, now);
    next = putFp(next, { ...baseFp(next, cityId, now), status: 'want', at: now });
  } else if (p.want === false && isWant(next, cityId)) {
    next = setSaved(next, { type: 'city', id: cityId, cityId }, false, now);
  }
  if (p.been === true) {
    const fp = baseFp(next, cityId, now);
    newStamp = !fp.stampAt;
    next = putFp(next, { ...fp, status: 'been', stampAt: fp.stampAt ?? now, at: now });
  } else if (p.been === false && isBeen(next, cityId)) {
    const fp = baseFp(next, cityId, now);
    next = putFp(next, { ...fp, status: isSaved(next, 'city', cityId) ? 'want' : 'none', at: now });
  }
  if (p.fav !== undefined || p.visitedAt !== undefined || p.note !== undefined) {
    const fp = baseFp(next, cityId, now);
    next = putFp(next, {
      ...fp,
      ...(p.fav !== undefined ? { fav: p.fav } : {}),
      ...(p.visitedAt !== undefined ? { visitedAt: p.visitedAt } : {}),
      ...(p.note !== undefined ? { note: p.note } : {}),
      at: now,
    });
  }
  return { state: next, newStamp };
}

/** Cities marked Been there, oldest visit first. */
export const beenCityIds = (s: TripState) =>
  s.fps.filter((f) => f.status === 'been')
    .sort((a, b) => (a.visitedAt ?? '').localeCompare(b.visitedAt ?? '') || (a.stampAt ?? 0) - (b.stampAt ?? 0))
    .map((f) => f.cityId);

export const validVisitedAt = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?$/.test(v);
