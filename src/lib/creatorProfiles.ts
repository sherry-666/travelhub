import 'server-only';
import { getCity, getFootprint, getRoute, getVideosByCreator } from './data';
import { tagsOf } from './tags';
import type { Creator, Video } from './types';

type Style = 'adventure' | 'motorcycle' | 'solo' | 'food' | 'culture' | 'family' | 'road' | 'urban' | 'nature' | 'couple' | 'travel';
type Portrait = { cover: string; brush: string; styles: Style[] };

// Editorial choices describe a channel, never which cities it visits.
const portraits: Record<string, Portrait> = {
  'blondie-in-china': { cover: 'market', brush: '烟火', styles: ['food', 'culture'] },
  'the-food-ranger': { cover: 'noodles', brush: '寻味', styles: ['food', 'urban'] },
  'jetlag-warriors': { cover: 'lake', brush: '亲子', styles: ['family', 'road'] },
  'ken-abroad': { cover: 'rail', brush: '都市', styles: ['urban', 'culture'] },
  'ishowspeed': { cover: 'skyline', brush: '都市', styles: ['urban'] },
  'flora-and-note': { cover: 'village', brush: '人文', styles: ['couple', 'culture', 'nature'] },
  'ludwig': { cover: 'road', brush: '骑行', styles: ['motorcycle', 'adventure', 'road'] },
  'imperatrice-wu': { cover: 'tea', brush: '漫游', styles: ['culture', 'food', 'urban'] },
  'mark-wiens': { cover: 'dumplings', brush: '寻味', styles: ['food', 'culture'] },
  'drew-binsky': { cover: 'grassland', brush: '山野', styles: ['adventure', 'culture'] },
  'dana-lucia': { cover: 'palace', brush: '人文', styles: ['culture', 'urban'] },
  'lost-leblanc': { cover: 'harbour', brush: '风光', styles: ['urban', 'nature'] },
  'the-china-traveller': { cover: 'mountains', brush: '人文', styles: ['culture', 'adventure'] },
  'pppeter': { cover: 'hotpot', brush: '烟火', styles: ['food', 'urban'] },
  'josie-lifts-things': { cover: 'temple', brush: '漫游', styles: ['culture', 'urban', 'nature'] },
  'itchy-boots': { cover: 'riding', brush: '山野', styles: ['adventure', 'motorcycle', 'solo'] },
  'seek-more-life': { cover: 'river', brush: '亲子', styles: ['family', 'nature'] },
  'travis-leon': { cover: 'city', brush: '都市', styles: ['urban', 'solo'] },
};

export function videoCities(v: Video) {
  return [...new Set([...v.cityIds, ...getRoute(v.id).map(s => s.poi.cityId)])].filter(id => getCity(id));
}

export function creatorProfile(c: Creator) {
  const videos = getVideosByCreator(c.id);
  const places = getFootprint(c.id);
  const cityIds = [...new Set(videos.flatMap(videoCities))];
  const styles = tagsOf(places.map(p => p.poi));
  const portrait: Portrait = Object.hasOwn(portraits, c.id) ? portraits[c.id] : {
    cover: 'village', brush: '旅途', styles: styles.length ? styles : ['travel'],
  };
  return {
    id: c.id, name: c.name, avatar: c.avatar, tint: c.tint, initials: c.initials, language: c.language,
    sample: !!c.sample, cityIds, videoCount: videos.length, placeCount: places.length, ...portrait,
  };
}

export type CreatorProfile = ReturnType<typeof creatorProfile>;

// Only reuse a province photograph if it actually depicts this city.
const cityScenes = new Map(Object.entries({
  zhangjiajie: 'hunan', harbin: 'heilongjiang', guangzhou: 'guangdong', huangshan: 'anhui',
  sanya: 'hainan', lhasa: 'tibet', macau: 'macau', 'hong-kong': 'hong-kong',
}));

export function cityScene(id: string) {
  const province = cityScenes.get(id);
  if (province) return `/provinces/${province}.webp`;
  if (id === 'xian' || id === 'qingdao') return `/creators/covers/${id}.webp`;
}
