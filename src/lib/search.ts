// Matching and ranking for the search page, the city list on Explore and the places of a city. It runs in
// the browser. The search page downloads its data from /[lang]/search/data.json (src/lib/searchData.ts).
import type { Locale } from './types';

export type SearchKind = 'city' | 'sight' | 'creator' | 'video';

/**
 * What the browser downloads to search. Lists instead of objects keep it small. Provinces, cities
 * and creators are given by their position in their own list; `names` has the shown name first.
 */
export type SearchData = {
  /** names */
  provinces: string[][];
  /** id, names, tagline, province, videos */
  cities: [string, string[], string, number, number][];
  /** id, names, city, videos */
  places: [string, string[], number, number][];
  /** id, name, bio, videos */
  creators: [string, string, string, number][];
  /** id, title, creator, cities */
  videos: [string, string, number, number[]][];
};

/** What a thing needs to be searched. */
export type Searchable = {
  kind: SearchKind;
  /** Names to compare with, in plain letters. */
  names: string[];
  /** Other words it can be found by: its city, province or creator. */
  details?: string;
  /** Names of the city or province it belongs to, when searching that name should list it. */
  within?: string[];
  /** Number of videos, to put the best-known places first. */
  videos?: number;
};
export type SearchEntry = Searchable & { title: string; sub: string; href: string };

/** "Xi’an" → "xian", "Shangri-La" → "shangri la", "Garzê" → "garze". */
export const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  .replace(/['’‘`´]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export function searchEntries(data: SearchData, lang: Locale): SearchEntry[] {
  const provinces = data.provinces.map((names) => ({ title: names[0], names: names.map(plain) }));
  const cities = data.cities.map(([id, names, sub, province, videos]) => {
    const p = provinces[province];
    return { id, title: names[0], sub, names: names.map(plain), province: p, videos };
  });
  const creators = data.creators.map(([id, name, bio, videos]) => ({ id, name, bio, videos }));
  return [
    ...cities.map((c): SearchEntry => ({
      kind: 'city', title: c.title, sub: [c.province?.title, c.sub].filter((s) => s && s !== c.title).join(' · '), href: `/${lang}/city/${c.id}`,
      names: c.names, within: c.province?.names, videos: c.videos,
    })),
    ...data.places.map(([id, names, city, videos]): SearchEntry => {
      const c = cities[city];
      return {
        kind: 'sight', title: names[0], sub: c?.title ?? '', href: `/${lang}/sight/${id}`,
        names: names.map(plain), details: [...(c?.names ?? []), ...(c?.province?.names ?? [])].join(' '), within: c?.names, videos,
      };
    }),
    ...creators.map((c): SearchEntry => ({
      kind: 'creator', title: c.name, sub: c.bio, href: `/${lang}/creator/${c.id}`,
      names: [plain(c.name)], details: plain(c.bio), videos: c.videos,
    })),
    ...data.videos.map(([id, title, creator, inCities]): SearchEntry => ({
      kind: 'video', title, sub: creators[creator]?.name ?? '', href: `/${lang}/video/${id}`,
      names: [plain(title)],
      details: [plain(creators[creator]?.name ?? ''), ...inCities.flatMap((i) => [...(cities[i]?.names ?? []), ...(cities[i]?.province?.names ?? [])])].join(' '),
    })),
  ];
}

const KIND_ORDER: Record<SearchKind, number> = { city: 0, sight: 1, creator: 2, video: 3 };
const NO_MATCH = 9;

/**
 * Everything that has all the words, best first: the name itself, things in the city or province of that
 * name, then names with the words in them. Without such a match, `close` is true and the hits are the
 * names that have the most of the words ("terracotta army" → Terracotta Warriors).
 */
export function search<E extends Searchable>(entries: E[], query: string): { hits: E[]; close: boolean } {
  const q = plain(query);
  if (!q) return { hits: [], close: false };
  const words = q.split(' ');
  // Spaces don't count, so "hongkong" is Hong Kong and "zhang jia jie" is Zhangjiajie.
  const loose = [...q.replace(/ /g, '')].join(' ?');
  const same = new RegExp(`^${loose}$`, 'u');
  const starts = new RegExp(`^${loose}`, 'u');
  const inside = new RegExp(`(^| )${loose}`, 'u');
  const rankName = (name: string) =>
    same.test(name) ? 0
    : inside.test(name) ? 2
    : words.every((w) => ` ${name}`.includes(` ${w}`)) ? 3
    : words.every((w) => name.includes(w)) ? 4
    : NO_MATCH;
  const rank = (e: E) => {
    const r = e.names.reduce((best, n) => Math.min(best, rankName(n)), NO_MATCH);
    if (r === 0) return r;
    // "Yunnan" lists the cities of Yunnan, "Beijing" the places in Beijing.
    if (e.within?.some((n) => same.test(n))) return 1;
    if (r > 2 && e.kind === 'city' && e.within?.some((n) => starts.test(n))) return 2;
    if (r === NO_MATCH && words.every((w) => e.details?.includes(w) || e.names.some((n) => n.includes(w)))) return 5;
    return r;
  };
  const sorted = (list: { e: E; r: number; i: number }[]) => list
    .sort((a, b) => a.r - b.r || KIND_ORDER[a.e.kind] - KIND_ORDER[b.e.kind] || (b.e.videos ?? 0) - (a.e.videos ?? 0) || a.i - b.i)
    .map(({ e }) => e);

  const hits = sorted(entries.map((e, i) => ({ e, i, r: rank(e) })).filter(({ r }) => r < NO_MATCH));
  if (hits.length || words.length < 2) return { hits, close: false };

  const long = words.filter((w) => w.length > 2);
  const has = (e: E) => long.filter((w) => e.names.some((n) => ` ${n}`.includes(` ${w}`))).length;
  const some = entries.map((e, i) => ({ e, i, r: -has(e) })).filter(({ r }) => r < 0);
  const most = Math.min(0, ...some.map(({ r }) => r));
  return { hits: sorted(some.filter(({ r }) => r === most)), close: true };
}
