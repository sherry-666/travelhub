// Read a public YouTube travel video with the Gemini API and list its stops,
// with any shop names or sign text visible on screen, as JSON.
//
// Usage (Node 22, no dependencies):
//   GEMINI_API_KEY=... node pipeline/gemini-job/gemini_video.mjs [youtube-url]
//
// Env:
//   GEMINI_API_KEY  required. Read only from the environment, never printed.
//   VIDEO_URL       the video to read when no URL argument is given. With neither,
//                   nothing is sent, so a redeploy of the Railway job never re-runs
//                   (and re-pays for) the last video by itself.
//   GEMINI_MODEL    optional, default gemini-3.8-flash.
//   MEDIA_RESOLUTION optional, default MEDIA_RESOLUTION_LOW (fewest tokens per frame;
//                   enough to read signs). MEDIUM or HIGH if a sign is too small.
//   HINT_TIMES      optional, comma-separated mm:ss times to look at closely.
//
// Output: the stops JSON and the token usage, between ===GEMINI_RESULT=== markers,
// on stdout. On Railway this runs as its own one-off service ("gemini-job"),
// separate from the website, so visitors can never trigger a Gemini call.
// Gemini reads the video from YouTube itself; nothing is downloaded here.

const url = process.argv[2] || process.env.VIDEO_URL;
const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";
const mediaResolution = process.env.MEDIA_RESOLUTION || "MEDIA_RESOLUTION_LOW";
const hints = (process.env.HINT_TIMES || "").split(",").map((s) => s.trim()).filter(Boolean);
const key = process.env.GEMINI_API_KEY;

if (!url) {
  console.log("No video given (set VIDEO_URL or pass a URL); nothing was sent to Gemini.");
  process.exit(0);
}

if (!key) {
  console.log("GEMINI_API_KEY is not set for this service; nothing was sent to Gemini.");
  process.exit(0);
}

const prompt = `This is a travel food video filmed in China. List every place the creators stop at, in video order.
For each stop give:
- start: the timestamp (mm:ss) when they arrive or the place first appears
- kind: one of cafe, restaurant, street_food, market, shop, sight, street, hotel, other
- shop_name_zh: the shop or place name exactly as written on any sign, menu, receipt or storefront on screen (Chinese characters), or null if none is readable
- shop_name_en: an English rendering of that name, or null
- sign_text: any other readable text that helps locate it (street names, address plates, landmarks, brand names), or null
- spoken_clues: anything said in the video that names or locates the place, or null
- what_happens: one short sentence
- name_confidence: high if the name is clearly readable on screen, medium if partly readable or only spoken, low if guessed, none if no name at all
- seen_at: the timestamps (mm:ss) of the frames where you read the name or sign
${hints.length ? `Look especially closely at the frames around ${hints.join(", ")} for storefront signs, door plates and menus.` : "Look closely at storefront signs, door plates and menus."}
Do not invent names. If no name is readable, use null and name_confidence "none".
Also give city (the city where the video takes place) and notes (anything uncertain).`;

const schema = {
  type: "OBJECT",
  properties: {
    city: { type: "STRING" },
    stops: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          start: { type: "STRING" },
          kind: { type: "STRING" },
          shop_name_zh: { type: "STRING", nullable: true },
          shop_name_en: { type: "STRING", nullable: true },
          sign_text: { type: "STRING", nullable: true },
          spoken_clues: { type: "STRING", nullable: true },
          what_happens: { type: "STRING" },
          name_confidence: { type: "STRING", enum: ["high", "medium", "low", "none"] },
          seen_at: { type: "ARRAY", items: { type: "STRING" } },
        },
        required: ["start", "kind", "what_happens", "name_confidence"],
      },
    },
    notes: { type: "STRING", nullable: true },
  },
  required: ["city", "stops"],
};

const body = {
  contents: [
    {
      parts: [
        { file_data: { file_uri: url } },
        { text: prompt },
      ],
    },
  ],
  generationConfig: {
    mediaResolution,
    responseMimeType: "application/json",
    responseSchema: schema,
  },
};

const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
const started = Date.now();
let res;
try {
  res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15 * 60 * 1000),
  });
} catch (e) {
  console.log(`Request failed before a response: ${e?.name || "Error"} ${e?.message || ""}`);
  process.exit(0);
}

const text = await res.text();
let data;
try {
  data = JSON.parse(text);
} catch {
  data = null;
}

if (!res.ok) {
  // Error bodies from the API carry no key, but trim them anyway.
  console.log(`Gemini returned HTTP ${res.status}: ${(data?.error?.message || text).slice(0, 1500)}`);
  process.exit(0);
}

const cand = data?.candidates?.[0];
const out = (cand?.content?.parts || []).map((p) => p.text || "").join("");
let parsed = null;
try {
  parsed = JSON.parse(out);
} catch {
  /* keep raw text */
}

console.log("===GEMINI_RESULT_START===");
console.log(
  JSON.stringify(
    {
      video: url,
      model: data?.modelVersion || model,
      mediaResolution,
      seconds: Math.round((Date.now() - started) / 1000),
      finishReason: cand?.finishReason,
      usage: data?.usageMetadata,
      result: parsed ?? out,
    },
    null,
    1,
  ),
);
console.log("===GEMINI_RESULT_END===");
