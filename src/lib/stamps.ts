// Original line-drawn landmark stamps for the China Travel Passport.
// Each drawing sits in a 100 x 100 box. Cities without their own drawing get a regional
// fallback stamp; add a drawing to ART and a row to LIST to give a city its own stamp later.

export type Shape = 'round' | 'square' | 'tall' | 'octagon' | 'oval' | 'arch';
export type StampDef = { id: string; zh: string; en: string; color: string; shape: Shape; custom?: boolean; seal?: string };
const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

export const RED = '#B23A2B', BLUE = '#1F4FA8', GOLD = '#A97A22', PAPER = '#FBF6EC';
const P = PAPER;
const waves = (y: number, n = 7, x0 = 6, w = 12, h = 4) => `<path d="M${x0} ${y} q${w / 2} -${h} ${w} 0${' t' + w + ' 0'.repeat(1)}${(' t' + w + ' 0').repeat(n - 2)}"/>`;
const tiersPagoda = (cx: number, base: number, n: number, w0: number, step: number, h: number) => {
  let s = '';
  for (let i = 0; i < n; i++) {
    const w = w0 - i * step, y = base - i * h, l = cx - w / 2, r = cx + w / 2;
    s += `<path d="M${l - 4} ${y - h + 3} Q${l} ${y - h + 2} ${l + 1} ${y - h} H${r - 1} Q${r} ${y - h + 2} ${r + 4} ${y - h + 3}"/>`;
    s += `<path d="M${l + 1} ${y - h + 3} V${y} M${r - 1} ${y - h + 3} V${y}"/>`;
    s += `<path d="M${cx - 2} ${y} v-3 a2 2 0 0 1 4 0 v3"/>`;
  }
  return s;
};
const roofRow = (x1: number, x2: number, y: number, lift = 6) => `<path d="M${x1} ${y} Q${x1 + 6} ${y - 1} ${x1 + 9} ${y - lift} H${x2 - 9} Q${x2 - 6} ${y - 1} ${x2} ${y}"/>`;

const ART: Record<string, string> = {
  beijing: `
    <path d="M10 92 H90 M16 86 H84 M22 80 H78"/>
    <path d="M30 80 V67 M40 80 V67 M50 80 V67 M60 80 V67 M70 80 V67"/>
    <path d="M12 66 Q28 63 33 55 H67 Q72 63 88 66"/>
    <path d="M36 55 V47 M64 55 V47 M44 55 V47 M56 55 V47"/>
    <path d="M24 47 Q38 45 41 38 H59 Q62 45 76 47"/>
    <path d="M43 38 V31 M57 38 V31"/>
    <path d="M34 31 Q45 29 47 22 H53 Q55 29 66 31"/>
    <path d="M50 22 V13"/><circle cx="50" cy="11" r="2.4" fill="currentColor"/>
    <path d="M8 18 q4 -3 8 0 q4 -3 8 0" opacity=".8"/>`,
  shanghai: `
    <path d="M38 80 L47 57 M62 80 L53 57 M50 80 V58"/>
    <circle cx="50" cy="48" r="10"/><path d="M41 45 H59 M41 51 H59"/>
    <path d="M47 38 V25 M53 38 V25"/>
    <circle cx="50" cy="20" r="6"/>
    <path d="M50 14 V3"/><circle cx="50" cy="8" r="2"/>
    <path d="M14 80 V62 H22 V80 M24 80 V56 L28 52 L32 56 V80 M70 80 V54 H78 V80 M80 80 V64 H88 V80"/>
    <path d="M6 80 H94"/>
    ${waves(88, 8, 4, 12, 4)}${waves(95, 7, 10, 12, 3)}`,
  chongqing: (() => {
    let s = '<path d="M6 94 V28 Q12 22 18 27"/>';
    [30, 45, 60, 75].forEach((y, i) => {
      s += roofRow(18, 84, y, 5);
      s += `<path d="M22 ${y} V${y + 11} M80 ${y} V${y + 11}"/>`;
      for (let x = 28; x <= 72; x += 11) s += `<rect x="${x}" y="${y + 3}" width="5" height="6" rx="1"/>`;
      if (i % 2 === 0) s += `<circle cx="${90}" cy="${y + 5}" r="2.6"/><path d="M90 ${y} V${y + 2.4}"/>`;
    });
    s += '<path d="M34 18 Q41 17 44 11 H56 Q59 17 66 18 M40 18 V30 M60 18 V30"/>';
    s += '<path d="M28 86 V93 M40 86 V93 M54 86 V93 M68 86 V93 M22 86 H80"/>';
    s += waves(97, 7, 10, 12, 3);
    return s;
  })(),
  chengdu: `
    <circle cx="26" cy="28" r="9" fill="currentColor"/><circle cx="70" cy="28" r="9" fill="currentColor"/>
    <circle cx="48" cy="52" r="28" fill="${P}"/>
    <ellipse cx="37" cy="50" rx="7" ry="10" transform="rotate(-32 37 50)" fill="currentColor"/>
    <ellipse cx="59" cy="50" rx="7" ry="10" transform="rotate(32 59 50)" fill="currentColor"/>
    <circle cx="38" cy="49" r="2.2" fill="${P}" stroke="none"/><circle cx="58" cy="49" r="2.2" fill="${P}" stroke="none"/>
    <ellipse cx="48" cy="62" rx="4" ry="3" fill="currentColor"/><path d="M44 68 Q48 71 52 68"/>
    <path d="M86 96 V14 M82 36 H90 M82 60 H90 M82 82 H90"/>
    <path d="M86 26 q9 -7 13 -3 q-7 5 -13 3 M86 48 q9 -7 13 -3 q-7 5 -13 3 M86 70 q-8 -6 -12 -1"/>
    <path d="M18 92 q10 -6 20 0 q10 -6 20 0"/>`,
  xian: `<path d="M16 94 H84 M22 88 H78"/>${tiersPagoda(50, 88, 7, 44, 4.6, 10.4)}<path d="M50 15 V6"/><circle cx="50" cy="5" r="2"/>
    <path d="M8 30 q4 -3 8 0 q4 -3 8 0 M76 22 q3 -2 6 0 q3 -2 6 0" opacity=".8"/>`,
  hangzhou: `
    <path d="M4 62 Q18 44 32 56 Q44 40 58 52"/>
    ${tiersPagoda(66, 80, 5, 28, 4, 10)}<path d="M66 30 V21"/><circle cx="66" cy="20" r="1.8"/>
    <path d="M52 80 H80 M48 84 H84"/>
    <path d="M8 10 Q20 12 26 24"/>
    <path d="M12 11 Q10 26 13 40 M17 13 Q15 30 18 46 M22 17 Q20 32 23 44 M25 22 Q24 32 26 38"/>
    ${waves(90, 8, 4, 12, 4)}${waves(97, 7, 10, 12, 3)}`,
  suzhou: `
    <path d="M4 30 Q50 20 96 30"/><path d="M8 26 v6 M16 24.5 v6 M24 23.3 v6 M32 22.4 v6 M40 21.8 v6 M48 21.6 v6 M56 21.7 v6 M64 22.2 v6 M72 23 v6 M80 24.2 v6 M88 25.6 v6"/>
    <path d="M10 33 V92 M90 33 V92 M6 92 H94"/>
    <circle cx="50" cy="60" r="25"/><circle cx="50" cy="60" r="21" opacity=".55"/>
    <path d="M40 84 Q36 76 42 72 Q48 70 50 76 Q54 72 58 76 Q62 80 58 84 Z" fill="currentColor"/>
    <path d="M60 82 V46 M56 54 H64 M56 66 H64"/>
    <path d="M60 50 q8 -5 12 -2 q-6 4 -12 2 M60 60 q-8 -5 -12 -2 q6 4 12 2"/>
    <path d="M16 46 h8 v10 h-8 z M20 46 v10 M16 51 h8" opacity=".85"/>`,
  guilin: `
    <circle cx="84" cy="16" r="6"/>
    <path d="M2 70 Q8 34 18 58 Q26 16 36 56 Q44 30 52 58 Q62 8 72 54 Q80 34 98 68"/>
    <path d="M2 70 H98"/>
    <path d="M10 76 H30 M44 76 H70 M78 78 H94" opacity=".7"/>
    <path d="M28 86 H62 L58 90 H32 Z"/>
    <path d="M46 86 V72 M40 76 L46 70 L52 76 Z M54 86 L66 64"/>
    ${waves(95, 8, 4, 12, 3)}`,
  zhangjiajie: `
    <path d="M14 94 V36 Q18 28 26 33 V94"/>
    <path d="M38 94 V18 Q45 10 53 17 V94"/>
    <path d="M66 94 V40 Q72 33 80 39 V94"/>
    <path d="M86 94 V58 Q90 54 94 58 V94"/>
    <path d="M45 14 l-5 -5 h4 l-3 -4 h8 l-3 4 h4 z" fill="currentColor"/>
    <path d="M20 31 l-4 -4 h8 z M73 36 l-4 -4 h8 z" fill="currentColor"/>
    <path d="M18 44 h4 M42 30 h6 M44 48 h5 M70 52 h5 M18 64 h5 M42 70 h6 M70 72 h5"/>
    <path d="M2 72 Q14 64 26 72 Q38 64 52 72 Q66 64 80 72 Q90 66 98 72" fill="${P}"/>`,
  harbin: `
    <path d="M36 50 Q35 36 50 24 Q65 36 64 50 Z" fill="${P}"/>
    <path d="M50 24 V10 M45 15 H55"/>
    <path d="M38 50 V62 H62 V50 M44 50 v8 M50 50 v8 M56 50 v8"/>
    <path d="M22 62 H78 V92 H22 Z"/>
    <path d="M24 62 V54 Q24 47 29 44 Q34 47 34 54 V62 M66 62 V54 Q66 47 71 44 Q76 47 76 54 V62"/>
    <path d="M29 44 V39 M71 44 V39"/>
    <path d="M44 92 V80 Q50 72 56 80 V92 M28 72 v8 M34 72 v8 M66 72 v8 M72 72 v8"/>
    <g transform="translate(14 18)"><path d="M0 -9 V9 M-7.8 -4.5 L7.8 4.5 M-7.8 4.5 L7.8 -4.5 M-2.5 -7 L0 -5 L2.5 -7 M-2.5 7 L0 5 L2.5 7"/></g>
    <path d="M4 96 H96"/>`,
  lhasa: `
    <path d="M2 94 Q26 76 50 78 Q74 76 98 94"/>
    <path d="M10 78 V58 H90 V78"/>
    <path d="M32 58 V36 H68 V58" fill="currentColor" fill-opacity=".18"/>
    <path d="M36 36 L40 29 H48 L50 36 M50 36 L52 29 H60 L64 36"/>
    <path d="M44 29 V25 M56 29 V25"/>
    <path d="M14 64 H86 M14 71 H86" stroke-dasharray="3 3"/>
    <path d="M36 42 H64 M36 49 H64" stroke-dasharray="3 3"/>
    <path d="M6 30 L14 22 L20 28" opacity=".7"/><path d="M78 24 L86 16 L94 24" opacity=".7"/>`,
  guangzhou: `
    <path d="M38 88 Q54 52 40 14 M62 88 Q46 52 60 14"/>
    <path d="M40 20 L58 32 M60 22 L43 34 M46 44 L54 56 M54 44 L46 56 M44 66 L57 78 M56 66 L43 78"/>
    <ellipse cx="50" cy="14" rx="10" ry="2.4"/>
    <path d="M50 12 V2"/>
    <path d="M10 88 V72 H18 V88 M20 88 V66 H26 V88 M74 88 V64 H82 V88 M84 88 V74 H92 V88"/>
    <path d="M4 88 H96"/>${waves(95, 8, 4, 12, 3)}`,
  shenzhen: `
    <circle cx="18" cy="18" r="6"/>
    <path d="M44 86 V22 L50 6 L56 22 V86 M47 30 H53 M47 46 H53 M47 62 H53"/>
    <path d="M18 86 V46 H30 V86 M22 54 h4 M22 62 h4 M22 70 h4"/>
    <path d="M32 86 V60 H40 V86"/>
    <path d="M60 86 V34 Q65 28 70 34 V86 M62 44 h6 M62 56 h6 M62 68 h6"/>
    <path d="M74 86 V54 H86 V86 M88 86 V66 H94 V86"/>
    <path d="M4 86 H96"/>${waves(93, 8, 4, 12, 3)}`,
  qingdao: `
    <path d="M14 30 q4 -4 8 0 q4 -4 8 0 M34 20 q3 -3 6 0 q3 -3 6 0" opacity=".85"/>
    <path d="M2 74 H62 M2 78 H62 M10 78 V86 M22 78 V86 M34 78 V86 M46 78 V86"/>
    <path d="M58 74 H90 M62 74 V62 M86 74 V62 M70 74 V64 M78 74 V64"/>
    <path d="M54 62 Q63 60 66 53 H82 Q85 60 94 62"/>
    <path d="M62 53 Q68 51 70 45 H78 Q80 51 86 53"/>
    <path d="M74 45 V38"/><circle cx="74" cy="37" r="1.8"/>
    ${waves(88, 8, 4, 12, 4)}${waves(95, 7, 10, 12, 3)}`,
  xiamen: `
    <path d="M4 76 Q22 52 40 58 Q52 40 62 46 Q76 50 96 76"/>
    <path d="M56 46 V32 H66 V46 M54 32 H68 M58 28 H64 V32"/>
    <circle cx="24" cy="58" r="5"/><circle cx="32" cy="54" r="4"/><circle cx="80" cy="56" r="5"/>
    <path d="M24 63 v6 M80 61 v6"/>
    <path d="M38 66 h12 v8 h-12 z M38 66 l6 -5 l6 5 M43 74 v-4 h4 v4"/>
    <path d="M4 76 H96"/>
    <path d="M58 84 H86 L82 89 H62 Z M66 84 V78 H78 V84"/>
    ${waves(95, 8, 4, 12, 3)}`,
  dali: `
    <path d="M2 50 L16 32 L26 42 L42 20 L58 40 L72 26 L98 50"/>
    <path d="M38 25 L42 28 L46 24 M68 30 L72 32 L76 29" />
    <path d="M50 88 V30 M46 34 H54 M45 40 H55 M45 46 H55 M45 52 H55 M45 58 H55 M45 64 H55 M45 70 H55 M45 76 H55"/>
    <path d="M50 30 V24"/><circle cx="50" cy="22" r="1.8"/>
    <path d="M24 88 V54 M21 58 H27 M20 64 H28 M20 70 H28 M20 76 H28 M24 54 V49"/>
    <path d="M76 88 V54 M73 58 H79 M72 64 H80 M72 70 H80 M72 76 H80 M76 54 V49"/>
    <path d="M4 88 H96"/>${waves(94, 8, 4, 12, 3)}`,
  lijiang: `
    <path d="M4 50 L24 22 L34 34 L48 12 L62 34 L72 24 L96 50"/>
    <path d="M20 28 L24 31 L28 27 M44 18 L48 22 L52 17 M68 29 L72 31 L76 28"/>
    <path d="M6 70 Q12 68 15 62 H43 Q46 68 52 70"/>
    <path d="M10 70 V82 M48 70 V82 M18 74 h6 v6 h-6 z M34 74 h6 v6 h-6 z"/>
    <path d="M46 82 Q52 80 55 74 H85 Q88 80 94 82"/>
    <path d="M50 82 V94 M90 82 V94 M60 86 h8 v6 h-8 z"/>
    <circle cx="22" cy="90" r="7"/><path d="M22 83 V97 M15 90 H29 M17 85 L27 95 M27 85 L17 95"/>
    <path d="M4 96 H96"/>`,
  'hong-kong': `
    <path d="M2 44 Q24 24 46 36 Q70 22 98 42"/>
    <path d="M62 72 V22 L66 16 L70 22 V72 M63 32 h6 M63 44 h6 M63 56 h6"/>
    <path d="M38 72 V30 L44 20 L50 30 V72 M38 30 L50 44 M50 30 L38 44 M38 44 L50 58 M50 44 L38 58"/>
    <path d="M14 72 V50 H22 V72 M24 72 V56 H32 V72 M74 72 V46 H82 V72 M84 72 V58 H92 V72"/>
    <path d="M4 72 H96"/>
    <path d="M22 86 Q40 92 60 86 L62 82 H20 Z"/>
    <path d="M30 82 V62 Q38 68 42 82 M44 82 V58 Q54 66 58 82 M30 68 H36 M30 74 H39 M44 66 H52 M44 74 H55"/>
    ${waves(95, 8, 4, 12, 3)}`,
  macau: `
    <path d="M8 96 H92 M12 92 H88"/>
    <path d="M16 92 V62 H84 V92"/>
    <path d="M24 92 V80 Q30 72 36 80 V92 M44 92 V78 Q50 70 56 78 V92 M64 92 V80 Q70 72 76 80 V92"/>
    <path d="M22 62 V44 H78 V62 M30 58 V50 Q34 46 38 50 V58 M46 58 V50 Q50 46 54 50 V58 M62 58 V50 Q66 46 70 50 V58"/>
    <path d="M30 44 V30 H70 V44 M44 42 V34 Q50 28 56 34 V42"/>
    <path d="M34 30 L50 16 L66 30"/>
    <path d="M50 16 V6 M46 9 H54"/>
    <path d="M20 62 H80 M26 44 H74" opacity=".6"/>`,
};

// Regional motif for cities without their own design yet.
const FALLBACK = (seal: string) => `
  <path d="M6 70 L22 50 L32 60 L48 38 L64 58 L74 48 L94 70" opacity=".9"/>
  ${waves(82, 8, 4, 12, 4)}
  <text x="50" y="40" text-anchor="middle" font-size="30" style="font-family:var(--font-brush),'Ma Shan Zheng',serif" fill="currentColor" stroke="none">${seal}</text>`;

// id, zh, en, colour, frame shape. The first 19 are Jing's priority list.
const LIST: [string, string, string, string, Shape][] = [
  ['beijing', '北京', 'Beijing', RED, 'square'], ['shanghai', '上海', 'Shanghai', BLUE, 'round'],
  ['chongqing', '重庆', 'Chongqing', RED, 'tall'], ['chengdu', '成都', 'Chengdu', BLUE, 'round'],
  ['xian', '西安', "Xi'an", GOLD, 'tall'], ['hangzhou', '杭州', 'Hangzhou', BLUE, 'octagon'],
  ['suzhou', '苏州', 'Suzhou', BLUE, 'square'], ['guilin', '桂林', 'Guilin', BLUE, 'oval'],
  ['zhangjiajie', '张家界', 'Zhangjiajie', GOLD, 'tall'], ['harbin', '哈尔滨', 'Harbin', BLUE, 'square'],
  ['lhasa', '拉萨', 'Lhasa', RED, 'square'], ['guangzhou', '广州', 'Guangzhou', RED, 'tall'],
  ['shenzhen', '深圳', 'Shenzhen', BLUE, 'square'], ['qingdao', '青岛', 'Qingdao', BLUE, 'octagon'],
  ['xiamen', '厦门', 'Xiamen', RED, 'round'], ['dali', '大理', 'Dali', BLUE, 'round'],
  ['lijiang', '丽江', 'Lijiang', GOLD, 'square'], ['hong-kong', '香港', 'Hong Kong', RED, 'octagon'],
  ['macau', '澳门', 'Macau', GOLD, 'arch'],
];
export const STAMPS: Record<string, StampDef> = Object.fromEntries(LIST.map(([id, zh, en, color, shape]) => [id, { id, zh, en, color, shape, custom: true }]));
export const CUSTOM_STAMP_IDS = LIST.map(l => l[0]);

export const FRAMES: Record<Shape, { outer: string; art: [number, number, number]; zh: number; en: number }> = {
  round: { outer: '<circle cx="60" cy="60" r="55" stroke-width="4"/><circle cx="60" cy="60" r="49.5" stroke-width="1.2"/>', art: [24, 13, .72], zh: 98, en: 108.5 },
  square: { outer: '<rect x="5" y="5" width="110" height="110" rx="9" stroke-width="4"/><rect x="10.5" y="10.5" width="99" height="99" rx="5" stroke-width="1.2"/>', art: [22, 13, .76], zh: 99, en: 108.5 },
  tall: { outer: '<rect x="16" y="3" width="88" height="114" rx="8" stroke-width="4"/><rect x="21.5" y="8.5" width="77" height="103" rx="4" stroke-width="1.2"/>', art: [26, 12, .68], zh: 96, en: 107 },
  octagon: { outer: '<path d="M38 5 H82 L115 38 V82 L82 115 H38 L5 82 V38 Z" stroke-width="4"/><path d="M40.5 11 H79.5 L109 40.5 V79.5 L79.5 109 H40.5 L11 79.5 V40.5 Z" stroke-width="1.2"/>', art: [24, 15, .72], zh: 97, en: 106.5 },
  oval: { outer: '<ellipse cx="60" cy="60" rx="56" ry="50" stroke-width="4"/><ellipse cx="60" cy="60" rx="50.5" ry="44.5" stroke-width="1.2"/>', art: [24, 16, .72], zh: 94, en: 103.5 },
  arch: { outer: '<path d="M14 116 V40 Q14 4 60 4 Q106 4 106 40 V116 Z" stroke-width="4"/><path d="M19.5 110.5 V41 Q19.5 9.5 60 9.5 Q100.5 9.5 100.5 41 V110.5 Z" stroke-width="1.2"/>', art: [25, 14, .7], zh: 97, en: 106.5 },
};

let n = 0;
export function stampSVG(s: StampDef, opts: { locked?: boolean; text?: boolean; size?: number; uid?: string; cityIntro?: boolean } = {}) {
  const { locked = false, text = true, size } = opts;
  const f = opts.cityIntro ? FRAMES.round : FRAMES[s.shape] || FRAMES.square;
  const color = locked ? '#C3CCDA' : s.color;
  const id = `gcink-${(opts.uid || String(++n)).replace(/[^\w-]/g, '')}`;
  const seed = [...s.id].reduce((a, c) => a + c.charCodeAt(0), 0) % 97;
  const art = opts.cityIntro && s.id === 'hangzhou' ? `
    ${tiersPagoda(74, 77, 5, 27, 4, 11)}
    <path d="M74 22V10M67 15h14M0 76Q31 39 62 76H47a16 16 0 0 0-32 0ZM1 69Q31 33 61 69M6 65v5m8-11v5m8-8v5m9-7v5m9-3v5m8-2v5"/>
    <path d="M0 36Q15 17 31 42Q45 28 54 43M39 16q5-5 10 0q5-5 10 0M0 78H100"/>
    ${waves(86, 8, 2, 12, 3)}${waves(94, 6, 14, 12, 3)}` : s.custom ? (ART[s.id] || '') : FALLBACK(esc(s.seal || s.zh[0]));
  const [ax, ay, sc] = opts.cityIntro ? [33, 31, .54] : f.art;
  const zhSize = s.zh.length > 2 ? 14 : 16.5;
  const filter = locked ? '' : `<defs><filter id="${id}" x="-6%" y="-6%" width="112%" height="112%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="${seed}" result="warp"/>
      <feDisplacementMap in="SourceGraphic" in2="warp" scale="${opts.cityIntro ? 1.1 : 2.6}" xChannelSelector="R" yChannelSelector="G" result="rough"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="2" seed="${seed + 5}" result="grain"/>
      <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -3.4 0 0 0 2.75" result="holes"/>
      <feComposite in="rough" in2="holes" operator="in"/>
    </filter></defs>`;
  const texts = opts.cityIntro ? `
    <path id="${id}-arc" d="M15 60 A45 45 0 0 0 105 60" stroke="none"/>
    <g fill="currentColor" stroke="none" text-anchor="middle">
      <text x="60" y="33" style="font-family:var(--font-brush),serif" font-size="${Math.min(18, 58 / s.zh.length)}">${esc(s.zh)}</text>
      <text font-size="${Math.min(9.5, 99 / s.en.length)}" font-weight="700" letter-spacing="1.2"><textPath href="#${id}-arc" startOffset="50%">${esc(s.en.toUpperCase())}</textPath></text>
      <circle cx="20" cy="63" r="2"/><circle cx="100" cy="63" r="2"/>
    </g>` : text ? `<text x="60" y="${f.zh}" text-anchor="middle" style="font-family:var(--font-brush),'Ma Shan Zheng',var(--font-hanzi),serif" font-size="${zhSize}" fill="currentColor" stroke="none">${esc(s.zh)}</text>
    <text x="60" y="${f.en}" text-anchor="middle" style="font-family:var(--font-sans),sans-serif" font-size="5.6" font-weight="700" letter-spacing="1.3" fill="currentColor" stroke="none">${esc(s.en.toUpperCase())}</text>` : '';
  const lockedArt = locked ? art.replace(/fill="currentColor"/g, 'fill="none"').replace(/fill-opacity="[^"]*"/g, '') : art;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" ${size ? `width="${size}" height="${size}"` : ''} style="color:${color}" color="${color}" aria-hidden="true">${filter}
    <g ${locked ? '' : `filter="url(#${id})"`} fill="none" stroke="${color}" stroke-linecap="round" stroke-linejoin="round" opacity="${locked ? 1 : .93}">
      <g fill="none">${f.outer}</g>
      <g transform="translate(${ax} ${ay}) scale(${sc})" stroke-width="${(opts.cityIntro ? 1.65 : 2.3) / sc}" color="${color}">${lockedArt.replace(/currentColor/g, color)}</g>
      ${texts.replace(/currentColor/g, color)}
    </g></svg>`;
}


const FALLBACK_SHAPES: Shape[] = ['round', 'square', 'octagon', 'oval', 'tall'];

/** The stamp for any city: its own drawing when it has one, otherwise a fallback that
 *  still differs by shape and colour so a passport doesn't look like one template. */
export function stampFor(c: { id: string; zh: string; en: string; seal?: string }): StampDef {
  const own = STAMPS[c.id];
  if (own) return { ...own, zh: c.zh || own.zh, en: c.en || own.en };
  const h = [...c.id].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const colors = [RED, BLUE, GOLD, BLUE, RED];
  return { id: c.id, zh: c.zh, en: c.en, seal: c.seal, color: colors[h % colors.length], shape: FALLBACK_SHAPES[(h >> 3) % FALLBACK_SHAPES.length] };
}
