// One-off job: look up candidate coordinates for the site's places in free, open sources
// (OpenStreetMap via Overpass and Nominatim, and Wikidata). It only prints candidates;
// a person (or a session) checks each one before it goes into the site's MongoDB (pois collection, via JOB=upsert).
// All three sources give WGS-84, which is what the site's map uses.
//
// Runs on Railway as the gemini-job service when JOB=geocode. Sends no keys, costs nothing.
// Reads geocode-queries.json next to this file. Output: per place, readable "GEO <id> | source | name | lat,lon | ..." lines, then GEO_END.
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
  const zh = q.terms.filter((t) => /[^\x00-\x7f]/.test(t)), en = q.terms.filter((t) => !/[^\x00-\x7f]/.test(t));
  const bb = `(${s},${w},${n},${e})`;
  const parts = [];
  if (zh.length) parts.push(`nwr["name"~"${zh.map(esc).join("|")}"]${bb};`);
  if (en.length) parts.push(`nwr["name"~"${en.map(esc).join("|")}",i]${bb};nwr["name:en"~"${en.map(esc).join("|")}",i]${bb};`);
  const body = `[out:json][timeout:40];(${parts.join("")});out center tags 20;`;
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

const f5 = (x) => (x == null ? "?" : (+x).toFixed(5));
function summarize(q, r) {
  const lines = [], seen = new Set();
  const score = (name = "") => (q.terms.some((t) => name === t) ? 0 : q.terms.some((t) => name.toLowerCase().includes(t.toLowerCase())) ? 1 : 2);
  if (Array.isArray(r.overpass)) {
    const hits = r.overpass.filter((h) => h.lat != null).sort((a, b) => score(a.tags.name) - score(b.tags.name)).slice(0, 6);
    for (const h of hits) {
      seen.add(h.osm);
      const t = h.tags, kind = t.tourism || t.amenity || t.shop || t.leisure || t.natural || t.historic || t.building || "";
      const ad = [t["addr:district"], t["addr:street"], t["addr:housenumber"]].filter(Boolean).join("");
      lines.push(`GEO ${q.id} | ovp | ${t.name || ""}${t["name:en"] ? " / " + t["name:en"] : ""} | ${f5(h.lat)},${f5(h.lon)} | ${kind} ${ad} ${t.wikidata || ""} | ${h.osm}`);
    }
    if (r.overpass.length > 6) lines.push(`GEO ${q.id} | ovp | (+${r.overpass.length - 6} more)`);
  } else lines.push(`GEO ${q.id} | ovp | ERROR`);
  for (const n of r.nominatim) {
    if (!Array.isArray(n.hits)) { lines.push(`GEO ${q.id} | nom "${n.q}" | ERROR`); continue; }
    for (const h of n.hits.slice(0, 3)) {
      if (seen.has(h.osm)) continue; seen.add(h.osm);
      lines.push(`GEO ${q.id} | nom "${n.q}" | ${(h.display || "").slice(0, 110)} | ${f5(h.lat)},${f5(h.lon)} | ${h.cls} | ${h.osm}`);
    }
  }
  for (const w of r.wikidata || []) if (w.lat != null) lines.push(`GEO ${q.id} | wd | ${w.zh || ""} / ${w.en || ""} - ${(w.desc || "").slice(0, 50)} | ${f5(w.lat)},${f5(w.lon)} | ${w.qid}`);
  return lines;
}

async function one(q, w) {
  const r = { id: q.id }, t0 = Date.now();
  r.overpass = await overpass(q, w);
  const t1 = Date.now();
  r.nominatim = [];
  for (const t of q.terms.slice(0, 2)) r.nominatim.push({ q: t, hits: await nominatim(t, q.bbox) });
  r.nominatim.push({ q: q.en, hits: await nominatim(q.en, q.bbox) });
  if (q.addr) r.nominatim.push({ q: q.addr, hits: await nominatim(q.addr, null) });
  const t2 = Date.now();
  if (q.wd) r.wikidata = await wikidata(q.terms[0]);
  const ms = `ovp ${t1 - t0}ms nom ${t2 - t1}ms wd ${Date.now() - t2}ms`;
  // Print a short, readable line per candidate as soon as the place is done.
  for (const line of summarize(q, r)) console.log(line);
  console.log(`GEO_DONE ${q.id} overpass=${Array.isArray(r.overpass) ? r.overpass.length : "err"} nom=${r.nominatim.map((x) => (Array.isArray(x.hits) ? x.hits.length : "err")).join(",")} ${ms}`);
}

const only = (process.env.GEO_ONLY || "").split(",").filter(Boolean);
const todo = only.length ? queries.filter((q) => only.includes(q.id)) : queries;
let next = 0;
const workers = +(process.env.GEO_WORKERS || 4);
await Promise.all([...Array(workers).keys()].map(async (w) => {
  while (next < todo.length) await one(todo[next++], w);
}));
console.log("GEO_END");
