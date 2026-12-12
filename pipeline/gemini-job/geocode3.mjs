// Third pass of the free place lookup (JOB=geocode3): streets named on shop signs, found with
// Nominatim inside the city's box (fast), and two street crossings with Overpass.
// Prints readable "GEO3 ..." lines; nothing is written anywhere. No keys, no cost.
const UA = "travelhub-geocoder/0.1 (+https://github.com/sherry-666/travelhub)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function getJson(url, opts = {}) {
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url, { ...opts, headers: { "User-Agent": UA, ...(opts.headers || {}) }, signal: AbortSignal.timeout(120000) });
      if (r.ok) return await r.json();
      console.log(`GEO3_HTTP ${r.status}`);
      await sleep(10000 * (i + 1));
    } catch (e) { console.log(`GEO3_ERR ${e}`); await sleep(5000); }
  }
  return null;
}
const f5 = (x) => (+x).toFixed(5);
const box = {
  mangshi: [24.4539, 98.5887, 0.15], mengzi: [23.3962, 103.3753, 0.12], wenling: [28.37, 121.38, 0.2],
  jiaojiang: [28.68, 121.44, 0.12], guiyang: [26.6, 106.7, 0.15], wuhan: [30.5928, 114.3055, 0.3],
  shenzhen: [22.5431, 114.0579, 0.35], lijiang: [27.0, 100.25, 0.6], hangzhou: [30.2741, 120.1551, 0.2],
};
const q = [
  ["mangshi", "仙池路"], ["mangshi", "镇南路"], ["mangshi", "斑色路"], ["mangshi", "金塔大街"], ["mangshi", "德佳超市"],
  ["mengzi", "锦华路"], ["mengzi", "富春路"], ["mengzi", "人民中路"], ["mengzi", "护海路"], ["mengzi", "农业技术推广中心"],
  ["wenling", "县前街"], ["wenling", "星光中路"], ["wenling", "政和路"], ["wenling", "长屿"], ["wenling", "北山菜场"], ["wenling", "卖鱼桥"], ["wenling", "三星桥"],
  ["jiaojiang", "宝龙水街"], ["guiyang", "北新区路"], ["guiyang", "正新街"], ["guiyang", "青山小区"],
  ["wuhan", "汉口站"], ["shenzhen", "大中华国际交易广场"], ["shenzhen", "大中华"], ["shenzhen", "欢乐港湾"],
  ["lijiang", "玉龙雪山"], ["lijiang", "甘海子"], ["hangzhou", "王星记扇"],
];
for (const [c, text] of q) {
  const [lat, lon, r] = box[c];
  const p = new URLSearchParams({ q: text, format: "jsonv2", limit: "4", "accept-language": "zh", viewbox: `${lon - r},${lat + r},${lon + r},${lat - r}`, bounded: "1" });
  const j = await getJson("https://nominatim.openstreetmap.org/search?" + p);
  if (!Array.isArray(j)) console.log(`GEO3 ${c} ${text} | ERROR`);
  else if (!j.length) console.log(`GEO3 ${c} ${text} | none`);
  else for (const h of j) console.log(`GEO3 ${c} ${text} | ${(h.display_name || "").slice(0, 90)} | ${f5(h.lat)},${f5(h.lon)} | ${h.category}/${h.type} | ${h.osm_type}/${h.osm_id} | bbox ${h.boundingbox?.map(f5).join(",")}`);
  await sleep(1200);
}
const crossings = [["mengzi", "锦华路", "富春路"], ["mangshi", "斑色路", "金塔大街"]];
for (const [c, a, b] of crossings) {
  const [lat, lon, r] = box[c];
  const bb = `(${lat - r},${lon - r},${lat + r},${lon + r})`;
  const body = `[out:json][timeout:90];way["highway"]["name"="${a}"]${bb}->.a;way["highway"]["name"="${b}"]${bb}->.b;node(w.a)->.na;node(w.b)->.nb;node.na.nb;out;`;
  const j = await getJson("https://overpass-api.de/api/interpreter", { method: "POST", body: "data=" + encodeURIComponent(body), headers: { "Content-Type": "application/x-www-form-urlencoded" } });
  console.log(`GEO3_X ${c} ${a}x${b} | ${j ? j.elements.map((n) => `${f5(n.lat)},${f5(n.lon)} node/${n.id}`).join(" ; ") || "none" : "ERROR"}`);
}
console.log("GEO3_END");
