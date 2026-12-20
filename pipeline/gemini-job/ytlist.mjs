// JOB=ytlist: list every upload of the channels in YT_LIST_HANDLES (comma-separated @handles),
// newest first, read from the public uploads playlist (free, no key). Stops at uploads older than
// YT_LIST_MAX_YEARS (default 3) years by YouTube's "N years ago" text.
// Output lines: YTLIST_CH <handle> <channelId>, YTLIST <handle> <videoId> <lengthSec|?> <age text as JSON> <title as JSON>,
// YTLIST_DONE <handle> <count>, then YTLIST_END.
const handles = (process.env.YT_LIST_HANDLES || "").split(",").map((s) => s.trim()).filter(Boolean);
const maxYears = Number(process.env.YT_LIST_MAX_YEARS || 3);
const H = { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36", "accept-language": "en-US,en;q=0.9", cookie: "SOCS=CAI; CONSENT=YES+1" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = async (s) => { console.log(s); await sleep(15); };
const txt = (t) => !t ? "" : t.simpleText || (t.runs || []).map((r) => r.text).join("") || t.content || "";
const secs = (s) => { const m = String(s || "").match(/^(\d+):(\d+)(?::(\d+))?$/); if (!m) return "?"; return m[3] ? +m[1] * 3600 + +m[2] * 60 + +m[3] : +m[1] * 60 + +m[2]; };
function walk(o, items, conts) {
  if (!o || typeof o !== "object") return;
  if (Array.isArray(o)) { for (const x of o) walk(x, items, conts); return; }
  if (o.playlistVideoRenderer) { const r = o.playlistVideoRenderer; items.push({ id: r.videoId, len: r.lengthSeconds || secs(txt(r.lengthText)), age: txt(r.videoInfo), title: txt(r.title) }); return; }
  if (o.videoRenderer) { const r = o.videoRenderer; items.push({ id: r.videoId, len: secs(txt(r.lengthText)), age: txt(r.publishedTimeText), title: txt(r.title) }); return; }
  if (o.lockupViewModel) {
    const r = o.lockupViewModel; const s = JSON.stringify(r);
    const len = (s.match(/"text":"(\d+:\d{2}(?::\d{2})?)"/) || [])[1];
    const age = (s.match(/"content":"([^"]*ago)"/) || [])[1] || "";
    items.push({ id: r.contentId, len: secs(len), age, title: r.metadata?.lockupMetadataViewModel?.title?.content || "" }); return;
  }
  if (o.continuationCommand && o.continuationCommand.token) conts.push(o.continuationCommand.token);
  for (const k in o) walk(o[k], items, conts);
}
const tooOld = (age) => { const m = age.match(/(\d+)\s+years?\s+ago/); return m && +m[1] > maxYears; };
for (const handle of handles) {
  let count = 0;
  try {
    const ch = await (await fetch(`https://www.youtube.com/${handle}`, { headers: H })).text();
    const cid = (ch.match(/"externalId":"(UC[\w-]{22})"/) || ch.match(/<meta itemprop="identifier" content="(UC[\w-]{22})"/) || ch.match(/"channelId":"(UC[\w-]{22})"/) || [])[1];
    await log(`YTLIST_CH ${handle} ${cid || "?"}`);
    if (!cid) continue;
    const html = await (await fetch(`https://www.youtube.com/playlist?list=UU${cid.slice(2)}`, { headers: H })).text();
    const key = (html.match(/"INNERTUBE_API_KEY":"([^"]+)"/) || [])[1];
    const ver = (html.match(/"INNERTUBE_CLIENT_VERSION":"([^"]+)"/) || [])[1] || "2.20241201.00.00";
    const data = JSON.parse((html.match(/var ytInitialData = (\{.*?\});<\/script>/s) || [])[1] || "{}");
    let items = [], conts = []; walk(data, items, conts);
    const seen = new Set(); let stop = false;
    for (let page = 0; page < 40 && !stop; page++) {
      for (const it of items) {
        if (!it.id || seen.has(it.id)) continue; seen.add(it.id);
        if (tooOld(it.age)) { stop = true; break; }
        count++; await log(`YTLIST ${handle} ${it.id} ${it.len} ${JSON.stringify(it.age)} ${JSON.stringify(it.title)}`);
      }
      const tok = conts.pop(); if (stop || !tok || !key) break;
      const r = await fetch(`https://www.youtube.com/youtubei/v1/browse?key=${key}&prettyPrint=false`, { method: "POST", headers: { ...H, "content-type": "application/json" },
        body: JSON.stringify({ context: { client: { clientName: "WEB", clientVersion: ver, hl: "en", gl: "US" } }, continuation: tok }) });
      const j = r.ok ? await r.json() : {}; items = []; conts = []; walk(j, items, conts);
      await sleep(500);
    }
  } catch (e) { await log(`YTLIST_ERR ${handle} ${String(e).slice(0, 120)}`); }
  await log(`YTLIST_DONE ${handle} ${count}`);
}
console.log("YTLIST_END");
