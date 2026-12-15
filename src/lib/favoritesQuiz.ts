import type { Locale } from './types';

/**
 * "Find my favorites" on the Explore page. The traveller first picks the season they're going,
 * then slides between two kinds of trip for each pair (left end, right end, or both in the middle).
 * The trips whose strengths fit those answers best, and that are good in that season, come first.
 */
export const TOPICS = [
  'history', 'future', 'mild', 'spicy', 'snow', 'sea', 'garden', 'desert',
  'ethnic', 'european', 'lively', 'slow', 'easy', 'adventure',
] as const;
export type Topic = (typeof TOPICS)[number];

type T = Record<Locale, string>;

/** Each this-or-that question: the left choice and the right choice. */
export const PAIRS: { a: Topic; b: Topic }[] = [
  { a: 'history', b: 'future' },
  { a: 'mild', b: 'spicy' },
  { a: 'snow', b: 'sea' },
  { a: 'garden', b: 'desert' },
  { a: 'ethnic', b: 'european' },
  { a: 'lively', b: 'slow' },
  { a: 'easy', b: 'adventure' },
];

/** The words on each side of a pair, and a short name for "Because you like …". */
export const CHOICES: Record<Topic, { label: T; short: T }> = {
  history: {
    label: { en: 'Thousand-year capitals', es: 'Capitales milenarias', fr: 'Capitales millénaires' },
    short: { en: 'ancient capitals', es: 'las capitales antiguas', fr: 'les capitales anciennes' },
  },
  future: {
    label: { en: 'Cities of the future', es: 'Ciudades del futuro', fr: 'Villes du futur' },
    short: { en: 'futuristic cities', es: 'las ciudades futuristas', fr: 'les villes futuristes' },
  },
  mild: {
    label: { en: 'Pure, original flavours', es: 'Sabores puros y originales', fr: 'Saveurs pures et authentiques' },
    short: { en: 'pure flavours', es: 'los sabores puros', fr: 'les saveurs authentiques' },
  },
  spicy: {
    label: { en: 'The spicier the better', es: 'Cuanto más picante, mejor', fr: 'Plus c’est épicé, mieux c’est' },
    short: { en: 'spicy food', es: 'la comida picante', fr: 'la cuisine épicée' },
  },
  snow: {
    label: { en: 'Snow, ice and high peaks', es: 'Nieve, hielo y altas cumbres', fr: 'Neige, glace et hauts sommets' },
    short: { en: 'snow and peaks', es: 'la nieve y las cumbres', fr: 'la neige et les sommets' },
  },
  sea: {
    label: { en: 'Waves, beaches and seafood', es: 'Olas, playas y marisco', fr: 'Vagues, plages et fruits de mer' },
    short: { en: 'the sea', es: 'el mar', fr: 'la mer' },
  },
  garden: {
    label: { en: 'Water towns and classical gardens', es: 'Pueblos de canales y jardines clásicos', fr: 'Villes d’eau et jardins classiques' },
    short: { en: 'water towns', es: 'los pueblos de canales', fr: 'les villes d’eau' },
  },
  desert: {
    label: { en: 'Deserts and the Silk Road', es: 'Desiertos y la Ruta de la Seda', fr: 'Déserts et route de la soie' },
    short: { en: 'the Silk Road', es: 'la Ruta de la Seda', fr: 'la route de la soie' },
  },
  ethnic: {
    label: { en: 'Minority cultures and exotic flavours', es: 'Culturas de minorías y sabores exóticos', fr: 'Cultures minoritaires et saveurs exotiques' },
    short: { en: 'minority cultures', es: 'las culturas de minorías', fr: 'les cultures minoritaires' },
  },
  european: {
    label: { en: 'European-style old streets', es: 'Calles antiguas de estilo europeo', fr: 'Vieilles rues de style européen' },
    short: { en: 'European-style streets', es: 'las calles de estilo europeo', fr: 'les rues de style européen' },
  },
  lively: {
    label: { en: 'Bright lights and nightlife', es: 'Luces y vida nocturna', fr: 'Lumières et vie nocturne' },
    short: { en: 'nightlife', es: 'la vida nocturna', fr: 'la vie nocturne' },
  },
  slow: {
    label: { en: 'Slow days and fresh air', es: 'Días tranquilos y aire puro', fr: 'Journées lentes et grand air' },
    short: { en: 'slow days', es: 'los días tranquilos', fr: 'les journées lentes' },
  },
  easy: {
    label: { en: 'Easy and comfortable', es: 'Fácil y cómodo', fr: 'Facile et confortable' },
    short: { en: 'easy travel', es: 'viajar con comodidad', fr: 'voyager facilement' },
  },
  adventure: {
    label: { en: 'Off the beaten path', es: 'Lejos de las rutas habituales', fr: 'Hors des sentiers battus' },
    short: { en: 'adventure', es: 'la aventura', fr: 'l’aventure' },
  },
};

export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
export type Season = (typeof SEASONS)[number];

export type Trip = {
  id: string;
  /** A province icon that stands for the trip. */
  icon: string;
  zh: string;
  name: T;
  tagline: T;
  intro: T;
  /** Site city ids to link, if those cities have pages. */
  cities: string[];
  /** 1..3 per topic; missing means not known for it. */
  strengths: Partial<Record<Topic, number>>;
  /** Strong in a mix of both sides of one pair (1..3): counts most when that slider sits in the middle. */
  balance?: { a: Topic; b: Topic; w: number };
  /** How good it is in spring, summer, autumn, winter: 0 (avoid) to 3 (its best time). */
  seasons: [number, number, number, number];
};

export const TRIPS: Trip[] = [
  {
    id: 'shanghai', icon: 'shanghai', zh: '上海', cities: ['shanghai'],
    name: { en: 'Shanghai', es: 'Shanghái', fr: 'Shanghai' },
    tagline: { en: 'Modern megacity, European-style streets', es: 'Megaciudad moderna y calles de estilo europeo', fr: 'Mégapole moderne, rues à l’européenne' },
    intro: {
      en: 'Skyscrapers across the river from the Bund’s old banks, leafy lanes of the former French Concession, and some of the best food in China.',
      es: 'Rascacielos frente a los viejos bancos del Bund, calles arboladas de la antigua Concesión Francesa y parte de la mejor comida de China.',
      fr: 'Des gratte-ciel face aux vieilles banques du Bund, les rues ombragées de l’ancienne Concession française et parmi les meilleures tables de Chine.',
    },
    strengths: { future: 3, european: 3, lively: 3, mild: 2, easy: 3, history: 1 },
    seasons: [3, 1, 3, 1],
  },
  {
    id: 'yunnan', icon: 'yunnan', zh: '云南 · 西双版纳', cities: ['kunming', 'dali', 'lijiang', 'shangri-la', 'mengzi', 'mangshi', 'baoshan'],
    name: { en: 'Yunnan & Xishuangbanna', es: 'Yunnan y Xishuangbanna', fr: 'Yunnan et Xishuangbanna' },
    tagline: { en: 'Exotic cultures, Southeast Asian flavours', es: 'Culturas exóticas y sabores del Sudeste Asiático', fr: 'Cultures exotiques, saveurs d’Asie du Sud-Est' },
    intro: {
      en: 'Dai temples and rainforest in the south, the old towns of Dali and Lijiang, and sour, herby food that tastes closer to Thailand than to Beijing.',
      es: 'Templos dai y selva en el sur, los cascos antiguos de Dali y Lijiang, y una cocina ácida y llena de hierbas más cercana a Tailandia que a Pekín.',
      fr: 'Temples dai et forêt tropicale au sud, vieilles villes de Dali et Lijiang, et une cuisine acidulée aux herbes plus proche de la Thaïlande que de Pékin.',
    },
    strengths: { ethnic: 3, slow: 3, spicy: 1, adventure: 1, easy: 1, snow: 1 },
    seasons: [3, 1, 3, 3],
  },
  {
    id: 'chongqing', icon: 'chongqing', zh: '重庆', cities: ['chongqing'],
    name: { en: 'Chongqing', es: 'Chongqing', fr: 'Chongqing' },
    tagline: { en: 'Cyberpunk city, the spicier the better', es: 'Ciudad ciberpunk, cuanto más picante mejor', fr: 'Ville cyberpunk, le plus épicé possible' },
    intro: {
      en: 'Neon towers stacked on cliffs, trains that run through buildings, and the hotpot that made Chinese chilli famous.',
      es: 'Torres de neón apiladas sobre acantilados, trenes que atraviesan edificios y el hotpot que hizo famoso el chile chino.',
      fr: 'Des tours de néon empilées sur les falaises, des trains qui traversent les immeubles et la fondue qui a rendu le piment chinois célèbre.',
    },
    strengths: { future: 3, spicy: 3, lively: 3, easy: 2 },
    seasons: [2, 0, 2, 1],
  },
  {
    id: 'west-sichuan', icon: 'sichuan', zh: '川藏', cities: ['chengdu', 'lhasa'],
    name: { en: 'Sichuan & Tibet', es: 'Sichuan y Tíbet', fr: 'Sichuan et Tibet' },
    tagline: { en: 'Snow peaks, Tibetan villages, the road to Lhasa', es: 'Picos nevados, aldeas tibetanas y la ruta a Lhasa', fr: 'Sommets enneigés, villages tibétains, la route de Lhassa' },
    intro: {
      en: 'From Chengdu into high Tibetan country: Siguniang Mountain, the Danba villages and Daocheng Yading, then on to Lhasa and the Potala Palace. Tibet needs a travel permit and a booked tour. Best in September and October.',
      es: 'Desde Chengdu hacia las tierras altas tibetanas: el monte Siguniang, las aldeas de Danba y Daocheng Yading, y luego hasta Lhasa y el Palacio de Potala. Para el Tíbet hace falta un permiso de viaje y un tour reservado. Mejor en septiembre y octubre.',
      fr: 'De Chengdu vers les hautes terres tibétaines : le mont Siguniang, les villages de Danba et Daocheng Yading, puis jusqu’à Lhassa et le palais du Potala. Le Tibet demande un permis de voyage et un circuit réservé. Idéal en septembre et octobre.',
    },
    strengths: { snow: 3, adventure: 3, ethnic: 2, spicy: 2, slow: 1 },
    seasons: [2, 2, 3, 0],
  },
  {
    id: 'hainan', icon: 'hainan', zh: '海南岛', cities: ['sanya', 'haikou'],
    name: { en: 'Hainan Island', es: 'Isla de Hainan', fr: 'Île de Hainan' },
    tagline: { en: 'Slow days, warm waves', es: 'Días tranquilos y olas cálidas', fr: 'Journées lentes, vagues chaudes' },
    intro: {
      en: 'China’s tropical island: palm beaches around Sanya, surf at Riyue Bay, Li and Miao villages in the green hills inland, and coconut chicken, warm even in winter.',
      es: 'La isla tropical de China: playas con palmeras en Sanya, surf en la bahía de Riyue, pueblos li y miao en las colinas verdes del interior y pollo al coco, cálida incluso en invierno.',
      fr: 'L’île tropicale de la Chine : plages de palmiers autour de Sanya, surf à la baie de Riyue, villages li et miao dans les collines vertes de l’intérieur, et poulet au coco, douce même en hiver.',
    },
    strengths: { sea: 3, slow: 3, easy: 2, ethnic: 2, mild: 1 },
    seasons: [2, 1, 2, 3],
  },
  {
    id: 'qingdao', icon: 'shandong', zh: '青岛', cities: [],
    name: { en: 'Qingdao', es: 'Qingdao', fr: 'Qingdao' },
    tagline: { en: 'Summer sea, seafood and beer', es: 'Mar de verano, marisco y cerveza', fr: 'Mer d’été, fruits de mer et bière' },
    intro: {
      en: 'Beaches, a German-built old town and Tsingtao beer, poured fresh in bags on the street and celebrated at the August beer festival. Dalian is a similar seaside pick.',
      es: 'Playas, un casco antiguo de origen alemán y cerveza Tsingtao, servida fresca en bolsas en la calle y celebrada en el festival de agosto. Dalian es una opción costera parecida.',
      fr: 'Des plages, une vieille ville bâtie par les Allemands et la bière Tsingtao, servie fraîche en sachet dans la rue et fêtée au festival d’août. Dalian est un choix balnéaire proche.',
    },
    strengths: { sea: 3, european: 2, lively: 2, mild: 2, easy: 2 },
    seasons: [1, 3, 2, 0],
  },
  {
    id: 'harbin', icon: 'heilongjiang', zh: '哈尔滨', cities: ['harbin'],
    name: { en: 'Harbin', es: 'Harbin', fr: 'Harbin' },
    tagline: { en: 'Fairy-tale ice, Russian streets', es: 'Hielo de cuento y calles rusas', fr: 'Glace de conte de fées, rues russes' },
    intro: {
      en: 'Onion domes on Central Street and a winter Ice and Snow World of glowing ice palaces, at minus twenty.',
      es: 'Cúpulas de cebolla en la calle Central y, en invierno, el Mundo de Hielo y Nieve con palacios de hielo iluminados, a veinte bajo cero.',
      fr: 'Des bulbes orthodoxes sur la rue Centrale et, en hiver, le Monde de glace et de neige et ses palais illuminés, par moins vingt.',
    },
    strengths: { snow: 3, european: 3, lively: 1, easy: 1, adventure: 1 },
    seasons: [0, 2, 1, 3],
  },
  {
    id: 'shenzhen-hk', icon: 'hong-kong', zh: '深圳 · 香港', cities: ['shenzhen', 'hong-kong'],
    name: { en: 'Shenzhen & Hong Kong', es: 'Shenzhen y Hong Kong', fr: 'Shenzhen et Hong Kong' },
    tagline: { en: 'High tech, robots, Cantonese seafood', es: 'Alta tecnología, robots y marisco cantonés', fr: 'High-tech, robots, fruits de mer cantonais' },
    intro: {
      en: 'Robot shops and drone shows in Shenzhen, a harbour skyline next door in Hong Kong, and dim sum and seafood on both sides of the border.',
      es: 'Tiendas de robots y espectáculos de drones en Shenzhen, el horizonte del puerto de Hong Kong al lado, y dim sum y marisco a ambos lados de la frontera.',
      fr: 'Boutiques de robots et spectacles de drones à Shenzhen, la baie de Hong Kong juste à côté, et dim sum et fruits de mer des deux côtés de la frontière.',
    },
    strengths: { future: 3, mild: 3, easy: 3, lively: 2, sea: 1 },
    seasons: [2, 1, 3, 2],
  },
  {
    id: 'xian', icon: 'shaanxi', zh: '西安', cities: ['xian'],
    name: { en: 'Xi’an', es: 'Xi’an', fr: 'Xi’an' },
    tagline: { en: 'Thousand-year capital, Terracotta Army', es: 'Capital milenaria y Guerreros de Terracota', fr: 'Capitale millénaire, armée de terre cuite' },
    intro: {
      en: 'Capital of thirteen dynasties: the Terracotta Army, a full city wall to cycle on, and the noodles and lamb of the Muslim Quarter.',
      es: 'Capital de trece dinastías: los Guerreros de Terracota, una muralla completa para recorrer en bici y los fideos y el cordero del Barrio Musulmán.',
      fr: 'Capitale de treize dynasties : l’armée de terre cuite, une muraille entière à parcourir à vélo, et les nouilles et l’agneau du quartier musulman.',
    },
    strengths: { history: 3, lively: 2, easy: 2, spicy: 1 },
    seasons: [3, 1, 3, 1],
  },
  {
    id: 'beijing-tianjin', icon: 'beijing', zh: '北京 · 天津', cities: ['beijing'],
    name: { en: 'Beijing & Tianjin', es: 'Pekín y Tianjin', fr: 'Pékin et Tianjin' },
    tagline: { en: 'Imperial palaces, the Great Wall', es: 'Palacios imperiales y la Gran Muralla', fr: 'Palais impériaux, Grande Muraille' },
    intro: {
      en: 'The Forbidden City, the Great Wall and hutong alleys, with Tianjin’s European-style old streets thirty minutes away by fast train.',
      es: 'La Ciudad Prohibida, la Gran Muralla y los hutongs, con las calles antiguas de estilo europeo de Tianjin a media hora en tren rápido.',
      fr: 'La Cité interdite, la Grande Muraille et les hutongs, avec les vieilles rues européennes de Tianjin à trente minutes en train rapide.',
    },
    strengths: { history: 1, easy: 2, lively: 1 },
    balance: { a: 'history', b: 'future', w: 3 },
    seasons: [2, 1, 3, 1],
  },
  {
    id: 'guilin', icon: 'guangxi', zh: '桂林', cities: ['guilin', 'yangshuo'],
    name: { en: 'Guilin & Yangshuo', es: 'Guilin y Yangshuo', fr: 'Guilin et Yangshuo' },
    tagline: { en: 'Karst peaks, the Li River, Zhuang and Yao villages', es: 'Picos kársticos, el río Li, aldeas zhuang y yao', fr: 'Pics karstiques, rivière Li, villages zhuang et yao' },
    intro: {
      en: 'Bamboo rafts on the Li River between karst peaks, cycling the Yulong River in Yangshuo, and Zhuang and Yao villages on the Longji rice terraces. Guilin rice noodles to finish.',
      es: 'Balsas de bambú por el río Li entre picos kársticos, paseos en bici junto al río Yulong en Yangshuo y aldeas zhuang y yao en las terrazas de arroz de Longji. Y para terminar, fideos de arroz de Guilin.',
      fr: 'Radeaux de bambou sur la rivière Li entre les pics karstiques, vélo le long de la rivière Yulong à Yangshuo et villages zhuang et yao sur les rizières en terrasses de Longji. Et pour finir, des nouilles de riz de Guilin.',
    },
    strengths: { slow: 3, ethnic: 2, garden: 2, easy: 2, adventure: 1, spicy: 1 },
    seasons: [3, 2, 3, 1],
  },
  {
    id: 'zhangjiajie', icon: 'hunan', zh: '张家界', cities: ['zhangjiajie', 'xiangxi'],
    name: { en: 'Zhangjiajie', es: 'Zhangjiajie', fr: 'Zhangjiajie' },
    tagline: { en: 'Sandstone pillars, Tianmen Mountain, Tujia and Miao towns', es: 'Pilares de arenisca, la montaña Tianmen y pueblos tujia y miao', fr: 'Piliers de grès, mont Tianmen, bourgs tujia et miao' },
    intro: {
      en: 'Walk among the sandstone pillars of Wulingyuan, ride the cable car up Tianmen Mountain to its glass skywalk and the cave arch of Heaven’s Gate, then sleep in Furong town by its waterfall. Hunan food is properly spicy.',
      es: 'Camina entre los pilares de arenisca de Wulingyuan, sube en teleférico a la montaña Tianmen, con su pasarela de cristal y el arco de la Puerta del Cielo, y duerme en el pueblo de Furong junto a su cascada. La comida de Hunan pica de verdad.',
      fr: 'Marchez parmi les piliers de grès de Wulingyuan, montez en téléphérique au mont Tianmen, avec sa passerelle de verre et l’arche de la Porte du Ciel, puis dormez au bourg de Furong près de sa cascade. La cuisine du Hunan est vraiment pimentée.',
    },
    strengths: { adventure: 3, spicy: 2, ethnic: 2, slow: 2, easy: 1 },
    seasons: [3, 2, 3, 1],
  },
  {
    id: 'xinjiang-dunhuang', icon: 'xinjiang', zh: '新疆 · 敦煌', cities: ['urumqi', 'kashgar', 'turpan', 'ili', 'hotan', 'hami'],
    name: { en: 'Xinjiang & Dunhuang', es: 'Xinjiang y Dunhuang', fr: 'Xinjiang et Dunhuang' },
    tagline: { en: 'Deserts, the Silk Road, grasslands', es: 'Desiertos, la Ruta de la Seda y praderas', fr: 'Déserts, route de la soie, steppes' },
    intro: {
      en: 'Singing sand dunes and the Mogao Caves at Dunhuang, then Uyghur bazaars, lamb skewers and alpine meadows across Xinjiang.',
      es: 'Dunas que cantan y las cuevas de Mogao en Dunhuang, y luego bazares uigures, brochetas de cordero y prados alpinos por todo Xinjiang.',
      fr: 'Dunes chantantes et grottes de Mogao à Dunhuang, puis bazars ouïghours, brochettes d’agneau et prairies alpines à travers le Xinjiang.',
    },
    strengths: { desert: 3, ethnic: 3, adventure: 3, history: 2 },
    seasons: [1, 3, 3, 0],
  },
  {
    id: 'xiamen', icon: 'fujian', zh: '厦门 · 土楼', cities: ['longyan'],
    name: { en: 'Xiamen & the Tulou', es: 'Xiamen y los tulou', fr: 'Xiamen et les tulou' },
    tagline: { en: 'Island villas, sea breeze, round earthen houses', es: 'Villas en una isla, brisa marina y casas redondas de tierra', fr: 'Villas sur une île, brise marine, maisons rondes en terre' },
    intro: {
      en: 'Car-free Gulangyu island with its old colonial villas and pianos, seaside walks and Minnan snacks in Xiamen, then a day trip to the round Hakka earthen houses (tulou) of Nanjing and Yongding.',
      es: 'La isla sin coches de Gulangyu con sus viejas villas coloniales y sus pianos, paseos junto al mar y tapas minnan en Xiamen, y una excursión a las casas redondas de tierra de los hakka (tulou) en Nanjing y Yongding.',
      fr: 'L’île sans voitures de Gulangyu avec ses vieilles villas coloniales et ses pianos, promenades en bord de mer et snacks minnan à Xiamen, puis une excursion vers les maisons rondes en terre des Hakka (tulou) de Nanjing et Yongding.',
    },
    strengths: { sea: 3, slow: 2, european: 2, history: 1, easy: 1 },
    seasons: [3, 1, 3, 2],
  },
  {
    id: 'inner-mongolia', icon: 'inner-mongolia', zh: '内蒙古', cities: ['chifeng', 'arxan', 'ulanqab', 'erenhot'],
    name: { en: 'Inner Mongolia', es: 'Mongolia Interior', fr: 'Mongolie-Intérieure' },
    tagline: { en: 'Grassland, yurts and horses, easy-to-reach desert', es: 'Praderas, yurtas y caballos, y un desierto fácil de alcanzar', fr: 'Prairies, yourtes et chevaux, un désert facile d’accès' },
    intro: {
      en: 'Ride horses across the Hulunbuir grassland, sleep in a yurt, eat roast lamb to the sound of the horsehead fiddle, and slide down the dunes of the Kubuqi desert. In winter Arxan turns to snow and hot springs.',
      es: 'Monta a caballo por las praderas de Hulunbuir, duerme en una yurta, come cordero asado al son del violín cabeza de caballo y deslízate por las dunas del desierto de Kubuqi. En invierno, Arxan se cubre de nieve y aguas termales.',
      fr: 'Chevauchez dans les prairies de Hulunbuir, dormez sous une yourte, mangez de l’agneau rôti au son de la vièle à tête de cheval et dévalez les dunes du désert de Kubuqi. En hiver, Arxan se couvre de neige et de sources chaudes.',
    },
    strengths: { ethnic: 3, desert: 3, snow: 2, adventure: 1, easy: 2 },
    seasons: [1, 3, 3, 2],
  },
  {
    id: 'suzhou-hangzhou', icon: 'jiangsu', zh: '苏州 · 杭州', cities: ['hangzhou'],
    name: { en: 'Suzhou & Hangzhou', es: 'Suzhou y Hangzhou', fr: 'Suzhou et Hangzhou' },
    tagline: { en: 'Water towns, gardens, Longjing tea', es: 'Pueblos de canales, jardines y té Longjing', fr: 'Villes d’eau, jardins, thé Longjing' },
    intro: {
      en: 'Classical gardens and canals in Suzhou, West Lake and the Longjing tea hills in Hangzhou, with old water towns in between.',
      es: 'Jardines clásicos y canales en Suzhou, el Lago del Oeste y las colinas de té Longjing en Hangzhou, con antiguos pueblos de canales entre ambas.',
      fr: 'Jardins classiques et canaux à Suzhou, le lac de l’Ouest et les collines de thé Longjing à Hangzhou, avec de vieilles villes d’eau entre les deux.',
    },
    strengths: { garden: 3, mild: 3, slow: 3, easy: 3, history: 2 },
    seasons: [3, 1, 3, 1],
  },
];

/**
 * Slider 1..5 between a pair → how much each side counts: the ends pick one side, the middle counts both a little.
 * The middle counts a bit under half, so one slider pushed to its end outweighs a row of middle answers
 * (otherwise Beijing, which wins on a middle first slider, beat people with a single strong wish).
 */
export const sideWeights = (v: number): [number, number] => (v === 3 ? [0.45, 0.45] : [(5 - v) / 4, (v - 1) / 4]);

export type Match = { trip: Trip; score: number; because: Topic[]; bestSeason: boolean };

/**
 * A trip scores the overlap of the traveller's preferences with its strengths, divided by the size
 * of its strengths (so being strong in things they don't want counts against it), then scaled by how
 * good it is in the season they picked.
 */
export function matchTrips(answers: number[], season: Season | null): Match[] {
  const pref: Partial<Record<Topic, number>> = {};
  PAIRS.forEach((p, i) => {
    const [wa, wb] = sideWeights(answers[i] ?? 3);
    pref[p.a] = wa;
    pref[p.b] = wb;
  });
  const full: Topic[] = [];
  PAIRS.forEach((p, i) => {
    if (answers[i] === 1) full.push(p.a);
    if (answers[i] === 5) full.push(p.b);
  });
  return TRIPS
    .map((trip) => {
      let dot = 0, norm = 0;
      const parts: { t: Topic; v: number }[] = [];
      for (const t of TOPICS) {
        const wt = trip.strengths[t] ?? 0;
        if (!wt) continue;
        const p = pref[t] ?? 0;
        dot += p * wt;
        norm += wt * wt;
        if (p > 0.3) parts.push({ t, v: p * wt });
      }
      if (trip.balance) {
        const { a, b, w } = trip.balance;
        const p = 2 * Math.min(pref[a] ?? 0, pref[b] ?? 0);
        dot += p * w;
        norm += w * w;
        if (p > 0.3) parts.push({ t: a, v: p * w }, { t: b, v: p * w - 0.01 });
      }
      const fit = season ? trip.seasons[SEASONS.indexOf(season)] : 2;
      const because = parts.sort((a, b) => b.v - a.v).slice(0, 3).map((x) => x.t);
      // A slider pushed all the way is the strongest wish: a trip that isn't good at it loses 15% per such wish,
      // so the first result more often has what the person wanted most.
      const missed = full.filter((t) => (trip.strengths[t] ?? 0) < 2).length;
      const score = (norm ? dot / Math.sqrt(norm) : 0) * (0.55 + 0.15 * fit) * 0.85 ** missed;
      return { trip, score, because, bestSeason: !!season && fit === 3 };
    })
    .sort((a, b) => b.score - a.score);
}

/**
 * The results to show: the best matches, but no strong wish (a slider pushed at least one step to a
 * side) is left without a result that is good at it. If the top n leave one out, the best-scoring trip
 * that has it takes the place of the weakest shown trip that adds nothing the others don't already cover.
 */
export function topTrips(answers: number[], season: Season | null, n = 3): Match[] {
  const all = matchTrips(answers, season);
  const strong: Topic[] = [];
  PAIRS.forEach((p, i) => {
    const v = answers[i] ?? 3;
    if (v <= 2) strong.push(p.a);
    if (v >= 4) strong.push(p.b);
  });
  const has = (m: Match, t: Topic) => (m.trip.strengths[t] ?? 0) >= 2;
  const shown = all.slice(0, n);
  const best = all[0]?.score ?? 0;
  for (const t of strong) {
    if (shown.some((m) => has(m, t))) continue;
    const cand = all.find((m) => !shown.includes(m) && has(m, t) && m.score >= best * 0.45);
    if (!cand) continue;
    // Replace from the bottom, never the top match, and never a trip that alone covers another wish.
    for (let k = shown.length - 1; k >= 1; k--) {
      const others = shown.filter((_, j) => j !== k);
      const needed = strong.some((u) => has(shown[k], u) && !others.some((m) => has(m, u)));
      if (!needed) { shown[k] = cand; break; }
    }
  }
  return shown.sort((a, b) => b.score - a.score);
}

