import type { Locale } from './types';

/**
 * "Find my favorites" on the Explore page: the traveller rates each topic from 1 (don't care)
 * to 5 (favourite), and the provinces whose strengths best fit those ratings come first.
 */
export const TOPICS = [
  'spicy', 'street', 'mountains', 'beach', 'history', 'spiritual',
  'city', 'wild', 'ethnic', 'oldtown', 'craft', 'winter',
] as const;
export type Topic = (typeof TOPICS)[number];

type T = Record<Locale, string>;

/** The question shown on each card, and a short name for it in "Because you like …". */
export const QUESTIONS: Record<Topic, { q: T; short: T }> = {
  spicy: {
    q: { en: 'Spicy food, the hotter the better', es: 'Comida picante, cuanto más, mejor', fr: 'La cuisine épicée, plus c’est fort, mieux c’est' },
    short: { en: 'spicy food', es: 'la comida picante', fr: 'la cuisine épicée' },
  },
  street: {
    q: { en: 'Street food and night markets', es: 'Comida callejera y mercados nocturnos', fr: 'La cuisine de rue et les marchés de nuit' },
    short: { en: 'street food', es: 'la comida callejera', fr: 'la cuisine de rue' },
  },
  mountains: {
    q: { en: 'Mountains and hiking', es: 'Montañas y senderismo', fr: 'La montagne et la randonnée' },
    short: { en: 'mountains', es: 'las montañas', fr: 'la montagne' },
  },
  beach: {
    q: { en: 'Beaches and islands', es: 'Playas e islas', fr: 'Les plages et les îles' },
    short: { en: 'beaches', es: 'las playas', fr: 'les plages' },
  },
  history: {
    q: { en: 'Palaces, emperors and ancient history', es: 'Palacios, emperadores e historia antigua', fr: 'Les palais, les empereurs et l’histoire ancienne' },
    short: { en: 'ancient history', es: 'la historia antigua', fr: 'l’histoire ancienne' },
  },
  spiritual: {
    q: { en: 'Temples, monasteries and sacred mountains', es: 'Templos, monasterios y montañas sagradas', fr: 'Les temples, les monastères et les montagnes sacrées' },
    short: { en: 'temples', es: 'los templos', fr: 'les temples' },
  },
  city: {
    q: { en: 'Big modern cities and skylines', es: 'Grandes ciudades modernas y rascacielos', fr: 'Les grandes villes modernes et leurs gratte-ciel' },
    short: { en: 'big cities', es: 'las grandes ciudades', fr: 'les grandes villes' },
  },
  wild: {
    q: { en: 'Grasslands, deserts and wide open spaces', es: 'Praderas, desiertos y grandes espacios abiertos', fr: 'Les steppes, les déserts et les grands espaces' },
    short: { en: 'wide open spaces', es: 'los grandes espacios', fr: 'les grands espaces' },
  },
  ethnic: {
    q: { en: 'Minority cultures and village life', es: 'Culturas de minorías y vida de pueblo', fr: 'Les cultures minoritaires et la vie de village' },
    short: { en: 'minority cultures', es: 'las culturas de minorías', fr: 'les cultures minoritaires' },
  },
  oldtown: {
    q: { en: 'Old towns, classical gardens and canals', es: 'Cascos antiguos, jardines clásicos y canales', fr: 'Les vieilles villes, les jardins classiques et les canaux' },
    short: { en: 'old towns', es: 'los cascos antiguos', fr: 'les vieilles villes' },
  },
  craft: {
    q: { en: 'Tea, porcelain and traditional crafts', es: 'Té, porcelana y artesanía tradicional', fr: 'Le thé, la porcelaine et l’artisanat traditionnel' },
    short: { en: 'tea and crafts', es: 'el té y la artesanía', fr: 'le thé et l’artisanat' },
  },
  winter: {
    q: { en: 'Snow, ice and winter festivals', es: 'Nieve, hielo y festivales de invierno', fr: 'La neige, la glace et les fêtes d’hiver' },
    short: { en: 'snow and ice', es: 'la nieve y el hielo', fr: 'la neige et la glace' },
  },
};

/** How strong each province or city-province is in each topic, 1 to 3 (missing means not known for it). */
export const STRENGTHS: Record<string, Partial<Record<Topic, number>>> = {
  beijing: { history: 3, city: 3, street: 1, spiritual: 1, mountains: 1 },
  tianjin: { city: 2, history: 1, street: 2 },
  shanghai: { city: 3, street: 2, oldtown: 2, history: 1 },
  chongqing: { spicy: 3, city: 3, street: 3, mountains: 1 },
  hebei: { history: 2, mountains: 2, beach: 1, spiritual: 1 },
  shanxi: { history: 3, oldtown: 3, spiritual: 2, street: 1 },
  'inner-mongolia': { wild: 3, ethnic: 2, winter: 1 },
  liaoning: { history: 1, beach: 2, city: 1, winter: 1 },
  jilin: { winter: 3, mountains: 2, ethnic: 1, wild: 1 },
  heilongjiang: { winter: 3, wild: 2, city: 1 },
  jiangsu: { oldtown: 3, history: 2, craft: 2, city: 1 },
  zhejiang: { oldtown: 3, craft: 2, city: 2, mountains: 1, beach: 1 },
  anhui: { mountains: 3, oldtown: 3, craft: 1 },
  fujian: { oldtown: 2, craft: 3, beach: 2, ethnic: 1, street: 2 },
  jiangxi: { craft: 3, mountains: 2, oldtown: 1 },
  shandong: { history: 2, spiritual: 2, beach: 2, mountains: 1 },
  henan: { history: 3, spiritual: 3, street: 2 },
  hubei: { mountains: 2, spiritual: 2, city: 2, street: 2, history: 1 },
  hunan: { spicy: 3, mountains: 3, ethnic: 2, oldtown: 2 },
  guangdong: { street: 3, city: 3, history: 1 },
  guangxi: { mountains: 3, ethnic: 2, beach: 1, wild: 1 },
  hainan: { beach: 3, street: 1, wild: 1 },
  sichuan: { spicy: 3, mountains: 3, wild: 2, street: 3, spiritual: 1, ethnic: 1 },
  guizhou: { ethnic: 3, mountains: 2, wild: 2, spicy: 2 },
  yunnan: { ethnic: 3, mountains: 3, oldtown: 3, craft: 2, wild: 2 },
  tibet: { spiritual: 3, mountains: 3, wild: 3, ethnic: 2 },
  shaanxi: { history: 3, street: 3, spiritual: 1, oldtown: 1 },
  gansu: { wild: 3, history: 2, spiritual: 2, mountains: 2 },
  qinghai: { wild: 3, spiritual: 2, ethnic: 2, mountains: 2 },
  ningxia: { wild: 2, history: 2 },
  xinjiang: { wild: 3, ethnic: 3, street: 3, mountains: 3 },
  taiwan: { street: 3, city: 2, mountains: 2, beach: 1, spiritual: 1 },
  'hong-kong': { city: 3, street: 3, beach: 1, mountains: 1 },
  macau: { city: 2, oldtown: 2, history: 2, street: 2 },
};

export type Ratings = Partial<Record<Topic, number>>;
export type Match = { id: string; score: number; because: Topic[] };

/**
 * Ratings 1..5 become 0..1 (1 = don't care counts for nothing). A province scores the overlap of the
 * ratings with its strengths, divided by the size of its strengths, so a province that is strong in
 * many things the traveller doesn't care about doesn't win on size alone.
 */
export function matchProvinces(ratings: Ratings, tieBreak: (id: string) => number = () => 0): Match[] {
  return Object.entries(STRENGTHS)
    .map(([id, w]) => {
      let dot = 0, norm = 0;
      const parts: { t: Topic; v: number }[] = [];
      for (const t of TOPICS) {
        const wt = w[t] ?? 0;
        if (!wt) continue;
        const p = ((ratings[t] ?? 1) - 1) / 4;
        dot += p * wt;
        norm += wt * wt;
        if (p > 0) parts.push({ t, v: p * wt });
      }
      const because = parts.sort((a, b) => b.v - a.v).slice(0, 3).map((x) => x.t);
      return { id, score: norm ? dot / Math.sqrt(norm) : 0, because };
    })
    .sort((a, b) => b.score - a.score || tieBreak(b.id) - tieBreak(a.id));
}
