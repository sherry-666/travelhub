// One-off job: look up candidate coordinates for the site's places in free, open sources
// (OpenStreetMap via Overpass and Nominatim, and Wikidata). It only prints candidates;
// a person (or a session) checks each one before it goes into data/seed/pois.json.
// All three sources give WGS-84, which is what the site's map uses.
//
// Runs on Railway as the gemini-job service when JOB=geocode. Sends no keys, costs nothing.
// Reads geocode-queries.json next to this file. Output: per place, base64 chunks "GEO_R <id> k/n ...", then GEO_END.
import { readFileSync } from "node:fs";

const UA = "travelhub-geocoder/0.1 (+https://github.com/sherry-666/travelhub)";
const queries = JSON.parse(readFileSync(new URL("./geocode-queries.json", import.meta.url), "utf8"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const OVERPASS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"];

async function getJson(url, opts = {}) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { ...opts, headers: { "User-Agent": UA, ...(opts.headers || {}) }, signal: AbortSignal.timeout(90000) });
      if (r.ok) return await r.json();
      if (r.status === 429 || r.status >= 500) { await sleep(5000 * (i + 1)); continue; }
      return { error: `HTTP ${r.status}` };
    } catch (e) { await sleep(3000); if (i === 2) return { error: String(e) }; }
  }
  return { error: "retries" };
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\"]/g, "\\$&");
const keep = ["name", "name:zh", "name:en", "brand", "amenity", "shop", "tourism", "leisure", "natural", "historic", "building", "addr:street", "addr:housenumber", "addr:city", "addr:district", "wikidata"];
const pick = (t = {}) => Object.fromEntries(Object.entries(t).filter(([k]) => keep.includes(k)));

async function overpass(q, worker = 0) {
  const [s, w, n, e] = q.bbox;
  const re = q.terms.map(esc).join("|");
  const body = `[out:json][timeout:80];nwr[~"^(name|name:zh|name:zh-Hans|name:en|brand|official_name|alt_name|old_name)$"~"${re}",i](${s},${w},${n},${e});out center tags 20;`;
  for (const ep of [OVERPASS[worker % 2], OVERPASS[(worker + 1) % 2]]) {
    const j = await getJson(ep, { method: "POST", body: "data=" + encodeURIComponent(body), headers: { "Content-Type": "application/x-www-form-urlencoded" } });
    if (j && j.elements) return j.elements.map((el) => ({ osm: `${el.type}/${el.id}`, lat: el.lat ?? el.center?.lat, lon: el.lon ?? el.center?.lon, tags: pick(el.tags) }));
    await sleep(2000);
  }
  return { error: "overpass failed" };
}

let nomChain = Promise.resolve();
const nomSlot = () => { const p = nomChain.then(() => sleep(1100)); nomChain = p; return p; };

async function nominatim(text, bbox) {
  const p = new URLSearchParams({ q: text, format: "jsonv2", limit: "5", "accept-language": "zh,en", countrycodes: "cn,tw,hk,mo" });
  if (bbox) { const [s, w, n, e] = bbox; p.set("viewbox", `${w},${n},${e},${s}`); p.set("bounded", "1"); }
  await nomSlot();
  const j = await getJson("https://nominatim.openstreetmap.org/search?" + p);
  if (!Array.isArray(j)) return j;
  return j.map((h) => ({ osm: `${h.osm_type}/${h.osm_id}`, lat: +h.lat, lon: +h.lon, cls: `${h.category || h.class}/${h.type}`, name: h.name, display: h.display_name }));
}

async function wikidata(term) {
  const p = new URLSearchParams({ action: "wbsearchentities", search: term, language: "zh", uselang: "zh", limit: "4", format: "json" });
  const s = await getJson("https://www.wikidata.org/w/api.php?" + p);
  const ids = (s.search || []).map((x) => x.id);
  if (!ids.length) return [];
  const g = await getJson("https://www.wikidata.org/w/api.php?" + new URLSearchParams({ action: "wbgetentities", ids: ids.join("|"), props: "claims|labels|descriptions", languages: "zh|en", format: "json" }));
  return ids.map((id) => {
    const e = g.entities?.[id] || {};
    const c = e.claims?.P625?.[0]?.mainsnak?.datavalue?.value;
    return { qid: id, zh: e.labels?.zh?.value, en: e.labels?.en?.value, desc: e.descriptions?.zh?.value || e.descriptions?.en?.value, lat: c?.latitude, lon: c?.longitude };
  });
}

async function one(q, w) {
  const r = { id: q.id };
  r.overpass = await overpass(q, w);
  r.nominatim = [];
  for (const t of q.terms.slice(0, 2)) r.nominatim.push({ q: t, hits: await nominatim(t, q.bbox) });
  r.nominatim.push({ q: q.en, hits: await nominatim(q.en, q.bbox) });
  if (q.addr) r.nominatim.push({ q: q.addr, hits: await nominatim(q.addr, null) });
  if (q.wd) r.wikidata = await wikidata(q.terms[0]);
  // Print each place as soon as it is done, so a stopped run keeps what it found.
  const b64 = Buffer.from(JSON.stringify(r)).toString("base64");
  const size = 3000, n = Math.ceil(b64.length / size);
  for (let k = 0; k < n; k++) console.log(`GEO_R ${q.id} ${k + 1}/${n} ${b64.slice(k * size, (k + 1) * size)}`);
  console.log(`GEO_DONE ${q.id} overpass=${Array.isArray(r.overpass) ? r.overpass.length : "err"} nom=${r.nominatim.map((x) => (Array.isArray(x.hits) ? x.hits.length : "err")).join(",")}`);
}

const only = (process.env.GEO_ONLY || "").split(",").filter(Boolean);
const todo = only.length ? queries.filter((q) => only.includes(q.id)) : queries;
let next = 0;
await Promise.all([0, 1, 2, 3].map(async (w) => {
  while (next < todo.length) await one(todo[next++], w);
}));
console.log("GEO_END");
