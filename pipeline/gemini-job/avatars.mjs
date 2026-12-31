// JOB=avatars: download each creator's YouTube profile picture (free, no key) and print it
// in base64 chunks (AVA_CHUNK), so it can be saved into public/creators/ in the website repo.
// Each creator is found from one of their public videos' watch page, or from their channel page.
import { createHash } from "node:crypto";
// AVA_ONLY=id1,id2 limits the run to those creators. Each chunk line carries the md5 of its text, to check a copy.
const LIST = {
  "blondie-in-china": { video: "RdB3wjdYns4" },
  "ken-abroad": { video: "eSqscdsPYRM" },
  "the-food-ranger": { video: "dwbHAdauKpg" },
  "jetlag-warriors": { video: "gp8w2q82jiU" },
  "ishowspeed": { channel: "@IShowSpeed", video: "tu0j963ZnJU" },
  "flora-and-note": { video: "ei8PTV0j_kE" },
  "ludwig": { channel: "@ludwig", video: "_41P6UrwQKY" },
  "imperatrice-wu": { video: "12MvFOUhXM4" },
  "mark-wiens": { video: "R4x9QJBfhXg" },
  "drew-binsky": { video: "vNR9QjmhH00" },
  "dana-lucia": { video: "Z72vkHyKXII" },
  "lost-leblanc": { video: "gBirt77qrmM" },
  "the-china-traveller": { channel: "@TravelinChina", video: "8ziQcOx8ypQ" },
  "pppeter": { channel: "@PPPeter_Official", video: "0kfhyOKM888" },
  "josie-lifts-things": { channel: "@josieliftsthings", video: "b5FtjD2I8es" },
  "itchy-boots": { channel: "@ItchyBoots", video: "xQ8GKOhAFVA" },
  "seek-more-life": { channel: "@seekmorelife", video: "ECWK52G3xdY" },
  "travis-leon": { channel: "@travisleon1", video: "MwsckIZlc0Q" },
  "the-china-adventure": { channel: "@TheChinaAdventure", video: "L_AUMr_z1hc" },
  "kara-and-nate": { channel: "@KaraandNate", video: "9cQZVzrmddg" },
  "world-nomac": { channel: "@worldnomac", video: "T_3rXichRR0" },
  "status-viajante": { channel: "@StatusViajante", video: "rEKbMn4WeR8" },
  "mundo-sem-fim": { channel: "@MundoSemFim", video: "VrcexQMrCSc" },
  "felipe-durante": { channel: "@felipedurantepelomundo", video: "PDUVxCKa8zk" },
  "cata-e-davi": { channel: "@cataedavi", video: "icWUYMdS968" },
  "haruyuki": { channel: "@imharuyuki", video: "Y8nP9J-H5g0" },
  "small-brained-american": { channel: "@SmallBrainedAmerican", video: "CQ2V7K9PuxM" },
  "homeless-pelican": { channel: "@HomelessPelican", video: "SpU63CE0JAc" },
  "livingbobby": { channel: "@LivingBobby", video: "V1mmGVLP8Io" },
  "expat-joel": { channel: "@ExpatJoel", video: "KqTuCxYQhhw" },
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = async (s) => { console.log(s); await sleep(30); };
const H = { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36", "accept-language": "en-US,en;q=0.9", cookie: "SOCS=CAI; CONSENT=YES+1" };
const unesc = (u) => u.replace(/\\u0026/g, "&").replace(/\\\//g, "/");
async function page(u) { const r = await fetch(u, { headers: H }); return r.ok ? await r.text() : ""; }
function fromChannel(html) {
  let m = html.match(/<meta property="og:image" content="([^"]+)"/);
  if (m) return m[1];
  m = html.match(/"avatar":\{"thumbnails":\[\{"url":"([^"]+)"/);
  return m ? unesc(m[1]) : null;
}
function fromVideo(html) {
  const m = html.match(/"videoOwnerRenderer":\{"thumbnail":\{"thumbnails":\[\{"url":"([^"]+)"/);
  const h = html.match(/"videoOwnerRenderer".{0,3000}?"canonicalBaseUrl":"(\/@[^"]+)"/);
  return { url: m ? unesc(m[1]) : null, handle: h ? h[1] : null };
}
const only = (process.env.AVA_ONLY || "").split(",").filter(Boolean);
for (const [id, src] of Object.entries(LIST)) {
  if (only.length && !only.includes(id)) continue;
  let url = null, handle = src.channel || null;
  try {
    if (src.channel) url = fromChannel(await page(`https://www.youtube.com/${src.channel}`));
    if (!url && src.video) { const v = fromVideo(await page(`https://www.youtube.com/watch?v=${src.video}`)); url = v.url; handle = handle || v.handle; }
    if (!url) { await log(`AVA_FAIL ${id} no-url`); continue; }
    url = url.replace(/=s\d+[^/]*$/, "=s240-c-k-c0x00ffffff-no-rj");
    if (url.startsWith("//")) url = "https:" + url;
    const r = await fetch(url, { headers: H });
    if (!r.ok) { await log(`AVA_FAIL ${id} img-${r.status}`); continue; }
    const buf = Buffer.from(await r.arrayBuffer());
    const b64 = buf.toString("base64"); const size = 1000; const n = Math.ceil(b64.length / size);
    await log(`AVA_META ${JSON.stringify({ id, handle, type: r.headers.get("content-type"), bytes: buf.length, url })}`);
    for (let k = 0; k < n; k++) { const part = b64.slice(k * size, (k + 1) * size); await log(`AVA_CHUNK ${id} ${k + 1}/${n} ${createHash("md5").update(part).digest("hex").slice(0, 8)} ${part}`); }
  } catch (e) { await log(`AVA_FAIL ${id} ${String(e).slice(0, 120)}`); }
  await sleep(800);
}
await log("AVA_END");
