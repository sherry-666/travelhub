// One-off job: find and download free-licence city photos from Wikimedia Commons
// for the Destinations tiles. Sends no keys, costs nothing.
//   JOB=images   search: for each city in image-queries.json, print up to 5 candidates
//                (title, licence, author, size) with a small thumbnail as base64 chunks.
//   JOB=images2  download: fetch the files listed in image-picks.json at 1200px wide
//                and print them as base64 chunks, with their licence and author.
// Output lines: IMG_META <json>, IMG_CHUNK <key> k/n <b64>, IMG_END.
import { readFileSync } from "node:fs";

const UA = "city-image-fetch/0.1 (one-off job; contact via Wikimedia Commons)";
const API = "https://commons.wikimedia.org/w/api.php";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const OK_LICENCE = /^(CC0|Public domain|PD|CC BY(-SA)? [0-9.]+)/i;
let lines = 0;
const log = async (s) => { console.log(s); if (++lines % 40 === 0) await sleep(400); };

async function get(url, as = "json") {
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(60000) });
      if (r.ok) return as === "json" ? await r.json() : Buffer.from(await r.arrayBuffer());
      if (r.status === 429 || r.status >= 500) { await sleep(4000 * (i + 1)); continue; }
      return null;
    } catch { await sleep(3000); }
  }
  return null;
}
const strip = (h = "") => h.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const meta = (p) => {
  const ii = p.imageinfo?.[0] || {}; const m = ii.extmetadata || {};
  return {
    title: p.title, w: ii.width, h: ii.height, mime: ii.mime,
    licence: m.LicenseShortName?.value || "", licenceUrl: m.LicenseUrl?.value || "",
    artist: strip(m.Artist?.value), credit: strip(m.Credit?.value).slice(0, 200),
    page: ii.descriptionurl, thumb: ii.thumburl, desc: strip(m.ImageDescription?.value).slice(0, 250),
  };
};
async function chunks(key, buf) {
  const b64 = buf.toString("base64"); const size = 1500; const n = Math.ceil(b64.length / size);
  for (let k = 0; k < n; k++) await log(`IMG_CHUNK ${key} ${k + 1}/${n} ${b64.slice(k * size, (k + 1) * size)}`);
}
const params = (o) => API + "?" + new URLSearchParams({ format: "json", formatversion: "2", ...o });
const IIPROP = { prop: "imageinfo", iiprop: "url|size|mime|extmetadata", iiextmetadatafilter: "LicenseShortName|LicenseUrl|Artist|Credit|ImageDescription" };

if (process.env.JOB === "images") {
  const q = JSON.parse(readFileSync(new URL("./image-queries.json", import.meta.url), "utf8"));
  for (const [city, terms] of Object.entries(q)) {
    const seen = new Set(); const picks = [];
    for (const t of terms) {
      let got = 0;
      for (const extra of [' incategory:"Quality_images"', ""]) {
        if (got >= 2) break;
        const d = await get(params({ action: "query", generator: "search", gsrsearch: `${t} filetype:bitmap${extra}`, gsrnamespace: "6", gsrlimit: "10", iiurlwidth: "240", ...IIPROP }));
        const pages = (d?.query?.pages || []).sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
        for (const p of pages) {
          const m = meta(p);
          if (seen.has(m.title) || !OK_LICENCE.test(m.licence) || !m.w || m.w < m.h * 1.2 || m.w < 1200 || !/jpeg|png|webp/.test(m.mime || "")) continue;
          seen.add(m.title); picks.push({ ...m, q: t, quality: !!extra }); got++;
          if (got >= 2) break;
        }
        await sleep(500);
      }
    }
    for (let i = 0; i < picks.length; i++) {
      const key = `${city}#${i}`;
      const { thumb, page, licenceUrl, credit, mime, ...rest } = picks[i];
      await log(`IMG_META ${JSON.stringify({ key, ...rest })}`);
    }
    await log(`IMG_CITY ${city} ${picks.length}`);
  }
} else {
  // images2: print each picked file's description, categories and date (text only), to check what it shows.
  const picks = JSON.parse(readFileSync(new URL("./image-picks.json", import.meta.url), "utf8"));
  for (const [key, title] of Object.entries(picks)) {
    const d = await get(params({ action: "query", titles: title, prop: "imageinfo|categories", cllimit: "30", iiprop: "extmetadata|size", iiextmetadatafilter: "ImageDescription|DateTimeOriginal|LicenseShortName|Artist" }));
    const p = d?.query?.pages?.[0]; const m = p?.imageinfo?.[0]?.extmetadata || {};
    await log(`IMG_DESC ${JSON.stringify({ key, title, desc: strip(m.ImageDescription?.value).slice(0, 400), date: strip(m.DateTimeOriginal?.value), cats: (p?.categories || []).map((c) => c.title.replace("Category:", "")).slice(0, 15) })}`);
    await sleep(500);
  }
}
await log("IMG_END");
