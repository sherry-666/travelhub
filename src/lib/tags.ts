// Topic tags (food / nature / culture). Shared by server pages and client components.
import type { Poi, Tag } from './types';

/** Default tags for each POI type. A POI can override them with its own `tags`. */
const TYPE_TAGS: Record<string, Tag[]> = {
  restaurant: ['food'], cafe: ['food'], market: ['food'], 'food-street': ['food', 'culture'],
  park: ['nature'], nature: ['nature'], lake: ['nature'], mountain: ['nature'], garden: ['nature', 'culture'],
  waterfront: ['nature'], viewpoint: ['nature'],
  temple: ['culture'], palace: ['culture'], museum: ['culture'], 'great-wall': ['culture'], wall: ['culture'],
  mosque: ['culture'], pagoda: ['culture'], landmark: ['culture'], street: ['culture'], neighborhood: ['culture'],
  square: ['culture'], 'water-town': ['culture'],
};

export const poiTags = (p: Pick<Poi, 'type' | 'tags'>): Tag[] => p.tags ?? TYPE_TAGS[p.type] ?? [];

/** Tags of a set of places, most common first. */
export function tagsOf(places: Pick<Poi, 'type' | 'tags'>[]): Tag[] {
  const n = new Map<Tag, number>();
  for (const p of places) for (const t of poiTags(p)) n.set(t, (n.get(t) ?? 0) + 1);
  return [...n.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t);
}

export const TAG_STYLE: Record<Tag, { bg: string; color: string; path: string }> = {
  // Bowl with chopsticks
  food: { bg: '#E6EEF9', color: '#1F4FA8', path: 'M3 12h18a9 9 0 0 1-18 0z M9 3l2 7 M15 3l-2 7' },
  // Mountain with a sun
  nature: { bg: '#E3F1EA', color: '#2F7A5B', path: 'M2 20l7-12 4 6 3-4 6 10z M17 3.5a1.5 1.5 0 1 0 0.01 0' },
  // Pagoda roof
  culture: { bg: '#F6ECDD', color: '#8A5212', path: 'M3 9c4 0 7-2 9-5 2 3 5 5 9 5 M6 9v11 M18 9v11 M3 20h18 M10 20v-5h4v5' },
};

/**
 * Places whose exact spot isn't known yet carry coordSource "city-approx" and the
 * city centre as lat/lng. Maps must not draw them as exact pins.
 */
export const isApprox = (p: Pick<Poi, 'coordSource'>) => p.coordSource === 'city-approx';

/**
 * coordSource values: "osm" / "wikidata" = the place itself in OpenStreetMap or Wikidata;
 * "osm-area" = centre of a large place (a lake, park, scenic area, street);
 * "near" = the street or area from the shop's sign or the video, not the door itself;
 * "city-approx" = only the city is known. All coordinates are WGS-84.
 */
export const isNear = (p: Pick<Poi, 'coordSource'>) => p.coordSource === 'near';
