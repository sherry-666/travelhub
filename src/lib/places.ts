// Places in a video. A video's stops (video_stops) follow the edited video, which is not the
// order of the real trip, and the same place can appear more than once. Everything shown to
// visitors counts and lists places by POI id, once each.
import type { Poi } from './types';

type StopLike = { poiId: string; startSec: number | null };

/** One entry per POI, in the order each first appears in the video, with every time it appears. */
export function uniquePlaces<S extends StopLike>(stops: S[]): { poiId: string; first: S; stops: S[]; times: number[] }[] {
  const byPoi = new Map<string, { poiId: string; first: S; stops: S[]; times: number[] }>();
  for (const s of stops) {
    const e = byPoi.get(s.poiId);
    if (e) e.stops.push(s);
    else byPoi.set(s.poiId, { poiId: s.poiId, first: s, stops: [s], times: [] });
  }
  for (const e of byPoi.values()) {
    e.times = [...new Set(e.stops.map((s) => s.startSec).filter((t): t is number => t != null))].sort((a, b) => a - b);
  }
  return [...byPoi.values()];
}

/** Number of distinct places among these stops. */
export const placeCount = (stops: { poiId: string }[]) => new Set(stops.map((s) => s.poiId)).size;

// How much a place says about a destination, by POI type: sights, culture, nature and local
// experiences first, then food, then shops and the like. Hotels, transport and clinics come last,
// but are still used when a video has nothing else.
const TIER: Record<string, number> = {
  landmark: 3, temple: 3, museum: 3, palace: 3, 'great-wall': 3, mosque: 3, pagoda: 3, wall: 3, garden: 3,
  nature: 3, mountain: 3, lake: 3, viewpoint: 3, waterfront: 3, beach: 3, cave: 3, park: 3, 'theme-park': 3, zoo: 3,
  street: 3, neighborhood: 3, 'water-town': 3, square: 3, 'food-street': 3, market: 3, village: 3, show: 3,
  restaurant: 2, cafe: 2, 'street-food': 2, bar: 2,
  shop: 1, venue: 1, spa: 1, other: 1,
  hotel: 0, transport: 0, clinic: 0,
};
export const placeTier = (p: Pick<Poi, 'type'>) => TIER[p.type] ?? 1;

/**
 * A video's places, most worth showing first: by type tier, then by how many creators have
 * featured the place, then by first appearance. Never infers a travel route.
 */
export function rankPlaces<P extends Pick<Poi, 'id' | 'type'>>(places: P[], creatorCount: (poiId: string) => number): P[] {
  const score = (p: P) => placeTier(p) * 10 + Math.min(Math.max(creatorCount(p.id) - 1, 0), 3) * 4;
  return places.map((p, i) => ({ p, i, s: score(p) }))
    .sort((a, b) => (placeTier(a.p) === 0 ? 1 : 0) - (placeTier(b.p) === 0 ? 1 : 0) || b.s - a.s || a.i - b.i)
    .map(({ p }) => p);
}
