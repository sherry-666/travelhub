import type { Locale } from './types';

/**
 * "Find my favorites" on the Explore page. The traveller first picks the season they're going,
 * then slides between two kinds of trip for each pair (left end, right end, or both in the middle).
 * The provinces whose strengths fit those answers best, and that are good in that season, come first.
 */
export const TOPICS = [
  'history', 'city', 'mild', 'spicy', 'mountains', 'beach', 'oldtown', 'wild',
  'spiritual', 'street', 'craft', 'ethnic', 'easy', 'remote',
] as const;
export type Topic = (typeof TOPICS)[number];

type T = Record<Locale, string>;

/** Each this-or-that question: the left choice and the right choice. */
export const PAIRS: { a: Topic; b: Topic }[] = [
  { a: 'history', b: 'city' },
  { a: 'mild', b: 'spicy' },
  { a: 'mountains', b: 'beach' },
  { a: 'oldtown', b: 'wild' },
  { a: 'spiritual', b: 'street' },
  { a: 'craft', b: 'ethnic' },
  { a: 'easy', b: 'remote' },
];

/** The words on each side of a pair, and a short name for "Because you like …". */
export const CHOICES: Record<Topic, { label: T; short: T }> = {
  history: {
    label: { en: 'Thousand-year imperial cities', es: 'Ciudades imperiales milenarias', fr: 'Cités impériales millénaires' },
    short: { en: 'imperial history', es: 'la historia imperial', fr: 'l’histoire impériale' },
  },
  city: {
    label: { en: 'Ultra-modern skylines', es: 'Rascacielos ultramodernos', fr: 'Gratte-ciel ultramodernes' },
    short: { en: 'modern cities', es: 'las ciudades modernas', fr: 'les villes modernes' },
  },
  mild: {
    label: { en: 'Pure, original flavours', es: 'Sabores puros y originales', fr: 'Saveurs pures et authentiques' },
    short: { en: 'pure flavours', es: 'los sabores puros', fr: 'les saveurs authentiques' },
  },
  spicy: {
    label: { en: 'The spicier the better', es: 'Cuanto más picante, mejor', fr: 'Plus c’est épicé, mieux c’est' },
    short: { en: 'spicy food', es: 'la comida picante', fr: 'la cuisine épicée' },
  },
  mountains: {
    label: { en: 'Snowy peaks and mountain trails', es: 'Picos nevados y senderos de montaña', fr: 'Sommets enneigés et sentiers de montagne' },
    short: { en: 'mountains', es: 'las montañas', fr: 'la montagne' },
  },
  beach: {
    label: { en: 'Beaches and islands', es: 'Playas e islas', fr: 'Plages et îles' },
    short: { en: 'beaches', es: 'las playas', fr: 'les plages' },
  },
  oldtown: {
    label: { en: 'Water towns and classical gardens', es: 'Pueblos de canales y jardines clásicos', fr: 'Villes d’eau et jardins classiques' },
    short: { en: 'old towns', es: 'los pueblos antiguos', fr: 'les vieilles villes' },
  },
  wild: {
    label: { en: 'Grasslands and deserts', es: 'Praderas y desiertos', fr: 'Steppes et déserts' },
    short: { en: 'wide open spaces', es: 'los grandes espacios', fr: 'les grands espaces' },
  },
  spiritual: {
    label: { en: 'Quiet temples and sacred mountains', es: 'Templos tranquilos y montañas sagradas', fr: 'Temples paisibles et montagnes sacrées' },
    short: { en: 'temples', es: 'los templos', fr: 'les temples' },
  },
  street: {
    label: { en: 'Night markets and street food', es: 'Mercados nocturnos y comida callejera', fr: 'Marchés de nuit et cuisine de rue' },
    short: { en: 'street food', es: 'la comida callejera', fr: 'la cuisine de rue' },
  },
  craft: {
    label: { en: 'Tea fields and porcelain kilns', es: 'Campos de té y hornos de porcelana', fr: 'Plantations de thé et fours à porcelaine' },
    short: { en: 'tea and crafts', es: 'el té y la artesanía', fr: 'le thé et l’artisanat' },
  },
  ethnic: {
    label: { en: 'Minority villages and festivals', es: 'Pueblos de minorías y sus fiestas', fr: 'Villages minoritaires et leurs fêtes' },
    short: { en: 'minority cultures', es: 'las culturas de minorías', fr: 'les cultures minoritaires' },
  },
  easy: {
    label: { en: 'Easy and comfortable', es: 'Fácil y cómodo', fr: 'Facile et confortable' },
    short: { en: 'easy travel', es: 'viajar con comodidad', fr: 'voyager facilement' },
  },
  remote: {
    label: { en: 'Off the beaten path', es: 'Lejos de las rutas habituales', fr: 'Hors des sentiers battus' },
    short: { en: 'adventure', es: 'la aventura', fr: 'l’aventure' },
  },
};

export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
export type Season = (typeof SEASONS)[number];

/** How strong each province or city-province is in each topic, 1 to 3 (missing means not known for it). */
export const STRENGTHS: Record<string, Partial<Record<Topic, number>>> = {
  beijing: { history: 3, city: 3, street: 1, spiritual: 1, mountains: 1, mild: 1, easy: 3 },
  tianjin: { city: 2, history: 1, street: 2, mild: 1, easy: 2 },
  shanghai: { city: 3, street: 2, oldtown: 2, history: 1, mild: 3, easy: 3 },
  chongqing: { spicy: 3, city: 3, street: 3, mountains: 1, easy: 2 },
  hebei: { history: 2, mountains: 2, beach: 1, spiritual: 1 },
  shanxi: { history: 3, oldtown: 3, spiritual: 2, street: 1 },
  'inner-mongolia': { wild: 3, ethnic: 2, remote: 2 },
  liaoning: { history: 1, beach: 2, city: 1, easy: 1 },
  jilin: { mountains: 2, ethnic: 1, wild: 1 },
  heilongjiang: { wild: 2, city: 1, oldtown: 1, remote: 1 },
  jiangsu: { oldtown: 3, history: 2, craft: 2, city: 1, mild: 3, easy: 3 },
  zhejiang: { oldtown: 3, craft: 2, city: 2, mountains: 1, beach: 1, mild: 3, easy: 3 },
  anhui: { mountains: 3, oldtown: 3, craft: 1, mild: 1, easy: 1 },
  fujian: { oldtown: 2, craft: 3, beach: 2, ethnic: 1, street: 2, mild: 2, easy: 2 },
  jiangxi: { craft: 3, mountains: 2, oldtown: 1 },
  shandong: { history: 2, spiritual: 2, beach: 2, mountains: 1, mild: 2, easy: 2 },
  henan: { history: 3, spiritual: 3, street: 2, easy: 1 },
  hubei: { mountains: 2, spiritual: 2, city: 2, street: 2, history: 1, easy: 2 },
  hunan: { spicy: 3, mountains: 3, ethnic: 2, oldtown: 2, easy: 1 },
  guangdong: { street: 3, city: 3, history: 1, mild: 3, easy: 3 },
  guangxi: { mountains: 3, ethnic: 2, beach: 1, wild: 1, easy: 1, remote: 1 },
  hainan: { beach: 3, street: 1, wild: 1, mild: 2, easy: 2 },
  sichuan: { spicy: 3, mountains: 3, wild: 2, street: 3, spiritual: 1, ethnic: 1, easy: 2, remote: 1 },
  guizhou: { ethnic: 3, mountains: 2, wild: 2, spicy: 2, remote: 2 },
  yunnan: { ethnic: 3, mountains: 3, oldtown: 3, craft: 2, wild: 2, easy: 1, remote: 2 },
  tibet: { spiritual: 3, mountains: 3, wild: 3, ethnic: 2, remote: 3 },
  shaanxi: { history: 3, street: 3, spiritual: 1, oldtown: 1, easy: 2 },
  gansu: { wild: 3, history: 2, spiritual: 2, mountains: 2, remote: 2 },
  qinghai: { wild: 3, spiritual: 2, ethnic: 2, mountains: 2, remote: 3 },
  ningxia: { wild: 2, history: 2, remote: 2 },
  xinjiang: { wild: 3, ethnic: 3, street: 3, mountains: 3, remote: 3 },
  taiwan: { street: 3, city: 2, mountains: 2, beach: 1, spiritual: 1, mild: 2, easy: 3 },
  'hong-kong': { city: 3, street: 3, beach: 1, mountains: 1, mild: 3, easy: 3 },
  macau: { city: 2, oldtown: 2, history: 2, street: 2, mild: 2, easy: 3 },
};

/** How good each place is in each season, 0 (avoid) to 3 (its best time): spring, summer, autumn, winter. */
const SEASON_FIT: Record<string, [number, number, number, number]> = {
  beijing: [2, 1, 3, 1], tianjin: [2, 1, 2, 1], shanghai: [3, 1, 3, 1], chongqing: [2, 0, 2, 1],
  hebei: [2, 2, 3, 2], shanxi: [2, 2, 3, 1], 'inner-mongolia': [1, 3, 2, 1], liaoning: [2, 2, 3, 2],
  jilin: [1, 3, 3, 3], heilongjiang: [1, 3, 2, 3], jiangsu: [3, 1, 3, 1], zhejiang: [3, 1, 3, 1],
  anhui: [3, 2, 3, 2], fujian: [2, 1, 3, 2], jiangxi: [3, 1, 2, 1], shandong: [2, 2, 3, 1],
  henan: [3, 1, 3, 1], hubei: [2, 1, 3, 1], hunan: [2, 1, 3, 1], guangdong: [2, 1, 3, 2],
  guangxi: [2, 1, 3, 2], hainan: [2, 1, 2, 3], sichuan: [2, 2, 3, 2], guizhou: [2, 3, 2, 1],
  yunnan: [3, 2, 3, 3], tibet: [1, 3, 2, 1], shaanxi: [2, 1, 3, 1], gansu: [1, 3, 3, 1],
  qinghai: [1, 3, 2, 0], ningxia: [1, 2, 3, 0], xinjiang: [2, 3, 3, 2], taiwan: [2, 1, 3, 2],
  'hong-kong': [2, 1, 3, 2], macau: [2, 1, 3, 2],
};
export const seasonFit = (id: string, s: Season) => SEASON_FIT[id]?.[SEASONS.indexOf(s)] ?? 1;

/** Slider 1..5 between a pair → how much each side counts: the ends pick one side, the middle counts both a little. */
export const sideWeights = (v: number): [number, number] => [(5 - v) / 4, (v - 1) / 4];

export type Match = { id: string; score: number; because: Topic[]; bestSeason: boolean };

/**
 * A province scores the overlap of the traveller's preferences with its strengths, divided by the size
 * of its strengths (so being strong in things they don't want counts against it), then scaled by how
 * good it is in the season they picked.
 */
export function matchProvinces(answers: number[], season: Season | null, tieBreak: (id: string) => number = () => 0): Match[] {
  const pref: Partial<Record<Topic, number>> = {};
  PAIRS.forEach((p, i) => {
    const [wa, wb] = sideWeights(answers[i] ?? 3);
    pref[p.a] = wa;
    pref[p.b] = wb;
  });
  return Object.entries(STRENGTHS)
    .map(([id, w]) => {
      let dot = 0, norm = 0;
      const parts: { t: Topic; v: number }[] = [];
      for (const t of TOPICS) {
        const wt = w[t] ?? 0;
        if (!wt) continue;
        const p = pref[t] ?? 0;
        dot += p * wt;
        norm += wt * wt;
        if (p > 0) parts.push({ t, v: p * wt });
      }
      const fit = season ? seasonFit(id, season) : 2;
      const because = parts.sort((a, b) => b.v - a.v).slice(0, 3).map((x) => x.t);
      return { id, score: (norm ? dot / Math.sqrt(norm) : 0) * (0.55 + 0.15 * fit), because, bestSeason: !!season && fit === 3 };
    })
    .sort((a, b) => b.score - a.score || tieBreak(b.id) - tieBreak(a.id));
}
