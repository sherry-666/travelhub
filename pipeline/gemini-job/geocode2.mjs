// Second pass of the free place lookup (JOB=geocode2): one Overpass query per city for the
// places still without a match, street lookups for sign addresses, and street crossings.
// Prints readable "GEO2 ..." lines; nothing is written anywhere. No keys, no cost.
const UA = "travelhub-geocoder/0.1 (+https://github.com/sherry-666/travelhub)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const OVP = "https://overpass-api.de/api/interpreter";

async function getJson(url, opts = {}) {
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url, { ...opts, headers: { "User-Agent": UA, ...(opts.headers || {}) }, signal: AbortSignal.timeout(120000) });
      if (r.ok) return await r.json();
      console.log(`GEO2_HTTP ${r.status} ${url.slice(0, 60)}`);
      await sleep(15000 * (i + 1));
    } catch (e) { console.log(`GEO2_ERR ${e}`); await sleep(5000); }
  }
  return null;
}
const ovp = (q) => getJson(OVP, { method: "POST", body: "data=" + encodeURIComponent(`[out:json][timeout:90];${q}`), headers: { "Content-Type": "application/x-www-form-urlencoded" } });
const f5 = (x) => (+x).toFixed(5);
const bb = (lat, lon, r) => `(${lat - r},${lon - r},${lat + r},${lon + r})`;

const cities = {
  mangshi: [24.4539, 98.5887, 0.15, ["大树咖啡", "银家", "户撒", "过手米线", "水果市场"]],
  wuhan: [30.5928, 114.3055, 0.3, ["三鲜豆皮", "民族工艺", "黄鹤楼邮", "蔡林记", "K COFFEE", "K Coffee"]],
  chongqing: [29.563, 106.5516, 0.12, ["魁星楼", "天津汤包", "江南丝语", "潮玩森林", "非遗烧饼", "高盛创富", "附属第二医院"]],
  chengdu: [30.6598, 104.0668, 0.45, ["洪氏烤", "冯校长", "明红蹄花", "胖哥面", "火爆吊龙", "三倒拐"]],
  guiyang: [26.647, 106.6302, 0.25, ["手包糯米饭", "无矾油条", "但家", "但佳源", "红糖碗饵", "盛记", "肉饼王", "味鼎", "遵义乡下豆腐", "彭记辣椒", "阿杜茶", "耳顺牛肉", "快合", "厕所馒头", "权记", "王林面食", "洋芋粑", "恋爱豆腐", "市场妈妈", "威宁土猪", "坝坝上", "刘三妹", "青山小区"]],
  baoshan: [25.112, 99.1618, 0.6, ["丛岗", "从岗", "金傣", "白龙潭", "乎壳", "新天地商贸城"]],
  mengzi: [23.3962, 103.3753, 0.12, ["榴乡", "过桥米线", "新蒙缘", "卷粉", "哈尼人家", "农业技术推广"]],
  taizhou: [28.5, 121.4, 0.35, ["乾头", "馅馒头", "北山菜场", "北山菜市场", "天然香", "姜汁", "胖子特色", "海鲜面"]],
  dali: [25.65, 100.2, 0.35, ["四方人家", "枫悦", "岛七", "白果馆", "一瓦堂"]],
  lijiang: [27.0, 100.25, 0.6, ["Tim Hortons", "天好咖啡", "中罗", "悬崖上的石头城", "奔马"]],
  shanghai: [31.2304, 121.4737, 0.5, ["三号仓库", "3号仓库", "3 Warehouse"]],
  hangzhou: [30.2741, 120.1551, 0.25, ["龙须酥", "王星记"]],
  shenzhen: [22.5431, 114.0579, 0.35, ["摩天轮", "湾区之光", "华明星", "Fistar", "大中华", "东部通航"]],
};

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\"]/g, "\\$&");
for (const [city, [lat, lon, r, terms]] of Object.entries(cities)) {
  const box = bb(lat, lon, r);
  const zh = terms.filter((t) => /[^\x00-\x7f]/.test(t)).map(esc).join("|"), en = terms.filter((t) => !/[^\x00-\x7f]/.test(t)).map(esc).join("|");
  const q = `(${zh ? `nwr["name"~"${zh}"]${box};` : ""}${en ? `nwr["name"~"${en}",i]${box};nwr["name:en"~"${en}",i]${box};nwr["brand"~"${en}",i]${box};` : ""});out center tags 80;`;
  const j = await ovp(q);
  if (!j) { console.log(`GEO2 ${city} | ovp ERROR`); continue; }
  for (const el of j.elements) {
    const t = el.tags || {}, kind = t.tourism || t.amenity || t.shop || t.leisure || t.building || t.highway || "";
    const ad = [t["addr:district"], t["addr:street"], t["addr:housenumber"]].filter(Boolean).join("");
    console.log(`GEO2 ${city} | ${t.name || ""}${t["name:en"] ? " / " + t["name:en"] : ""} | ${f5(el.lat ?? el.center.lat)},${f5(el.lon ?? el.center.lon)} | ${kind} ${ad} | ${el.type}/${el.id}`);
  }
  console.log(`GEO2 ${city} | (${j.elements.length} hits)`);
  await sleep(8000);
}

// Streets named on shop signs: every OSM way with that name near the city, with its extent.
const streets = [
  ["mangshi", "仙池路"], ["mangshi", "镇南路"], ["mangshi", "斑色路"], ["mangshi", "金塔大街"],
  ["mengzi", "锦华路"], ["mengzi", "富春路"], ["mengzi", "人民中路"], ["mengzi", "护海路"],
  ["taizhou", "县前街"], ["taizhou", "星光中路"], ["taizhou", "政和路"], ["taizhou", "葭中路"],
  ["guiyang", "北新区路"], ["guiyang", "正新街"],
];
for (const [city, name] of streets) {
  const [lat, lon, r] = cities[city];
  const j = await ovp(`way["highway"]["name"="${name}"]${bb(lat, lon, r)};out geom;`);
  if (!j) { console.log(`GEO2_ST ${city} ${name} | ERROR`); continue; }
  const pts = j.elements.flatMap((w) => w.geometry || []);
  if (!pts.length) { console.log(`GEO2_ST ${city} ${name} | none`); await sleep(5000); continue; }
  const la = pts.map((p) => p.lat), lo = pts.map((p) => p.lon);
  const mid = pts[Math.floor(pts.length / 2)];
  console.log(`GEO2_ST ${city} ${name} | ${j.elements.length} ways | lat ${f5(Math.min(...la))}..${f5(Math.max(...la))} lon ${f5(Math.min(...lo))}..${f5(Math.max(...lo))} | mid ${f5(mid.lat)},${f5(mid.lon)}`);
  await sleep(5000);
}

// Street crossings named on signs.
const crossings = [["mengzi", "锦华路", "富春路"], ["mangshi", "斑色路", "金塔大街"]];
for (const [city, a, b] of crossings) {
  const [lat, lon, r] = cities[city];
  const box = bb(lat, lon, r);
  const j = await ovp(`way["highway"]["name"="${a}"]${box}->.a;way["highway"]["name"="${b}"]${box}->.b;node(w.a)->.na;node(w.b)->.nb;node.na.nb;out;`);
  if (!j) { console.log(`GEO2_X ${city} ${a}x${b} | ERROR`); continue; }
  console.log(`GEO2_X ${city} ${a}x${b} | ${j.elements.map((n) => `${f5(n.lat)},${f5(n.lon)} node/${n.id}`).join(" ; ") || "none"}`);
  await sleep(5000);
}
console.log("GEO2_END");
