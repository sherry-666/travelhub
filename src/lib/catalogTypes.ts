// Public site data the My China Trip and My Footprint pages need, in a compact shape the browser
// can use to show saved items. It holds no private data; the saved list itself is read in the browser.
import type { Tag } from './types';

export type CCity = { id: string; name: string; zh: string; seal: string; tint: string; img: string | null; prov: string; lng: number; lat: number };
export type CPlace = { id: string; name: string; zh: string; city: string; tags: Tag[]; food: boolean };
export type CVideo = { id: string; title: string; creator: string; city: string | null; dur: number; yt: string | null };
export type CCreator = { id: string; name: string; avatar: string | null; initials: string; tint: string; n: number };
export type Catalog = {
  cities: CCity[]; places: CPlace[]; videos: CVideo[]; creators: CCreator[];
  /** Province id → name in the page language. */
  provinces: Record<string, string>;
};

export function indexCatalog(c: Catalog) {
  return {
    city: new Map(c.cities.map((x) => [x.id, x])),
    place: new Map(c.places.map((x) => [x.id, x])),
    video: new Map(c.videos.map((x) => [x.id, x])),
    creator: new Map(c.creators.map((x) => [x.id, x])),
  };
}
export type CatalogIndex = ReturnType<typeof indexCatalog>;
export const ytThumb = (yt: string | null) => (yt ? `https://i.ytimg.com/vi/${yt}/mqdefault.jpg` : null);
