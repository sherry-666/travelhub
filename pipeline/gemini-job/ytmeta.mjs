// JOB=ytmeta: print the publish date and length of each YouTube video in YT_META_IDS
// (comma-separated video ids), read from the public watch page (free, no key).
// Output lines: YTMETA <id> <publishDate> <lengthSeconds>, YTMETA_TITLE <id> <title as JSON string>,
// YTMETA_CHANNEL <id> <channelId>, then YTMETA_END.
const ids = (process.env.YT_META_IDS || "").split(",").map((s) => s.trim()).filter(Boolean);
const H = { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36", "accept-language": "en-US,en;q=0.9", cookie: "SOCS=CAI; CONSENT=YES+1" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (const id of ids) {
  try {
    const r = await fetch(`https://www.youtube.com/watch?v=${id}`, { headers: H });
    const html = r.ok ? await r.text() : "";
    const pub = (html.match(/"publishDate":"([^"]+)"/) || html.match(/"uploadDate":"([^"]+)"/) || [])[1] || "?";
    const len = (html.match(/"lengthSeconds":"(\d+)"/) || [])[1] || "?";
    console.log(`YTMETA ${id} ${pub} ${len}`);
    const title = (html.match(/<meta name="title" content="([^"]*)"/) || [])[1];
    if (title) console.log(`YTMETA_TITLE ${id} ${JSON.stringify(title.replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"'))}`);
    const ch = (html.match(/"channelId":"(UC[\w-]{22})"/) || [])[1];
    if (ch) console.log(`YTMETA_CHANNEL ${id} ${ch}`);
  } catch (e) { console.log(`YTMETA ${id} ? ? ${String(e).slice(0, 80)}`); }
  await sleep(300);
}
console.log("YTMETA_END");
