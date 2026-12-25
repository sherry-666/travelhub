# Go China — China travel MVP

A website for foreign travelers planning a trip to China. Each city has a guide, its
sights, and YouTubers' travel videos. Every video is mapped stop by stop, and each
creator has a map of everywhere they've been. English, Spanish and French.

> **Sample data.** The 7 creators and 18 videos are invented, so no route is attributed
> to a real YouTuber. The 5 cities and 48 sights are real places with approximate
> coordinates; opening hours and ticket prices are left blank until checked.

## Run it

Needs Node.js 22 (see `.nvmrc`).

```bash
npm install
npm run dev        # http://localhost:3000 → redirects to /en, /es or /fr
```

Production build: `npm run build && npm start`.

## What's in it

| Page | Path |
|---|---|
| Home: "where people are traveling" map (last 7 days, trips in progress), just uploaded, cities | `/en` |
| Explore: province map with each province's guide, top and full lists; trip finder; every city by province with a search | `/en/destinations` |
| City guide: intro, best time, sights map with filmed routes, sights with a search, videos by language | `/en/city/chengdu` |
| Sight guide: summary, map, videos that stop here (jump to the second) | `/en/sight/panda-base` |
| Video route: player synced with the map, stop list, previous/next | `/en/video/lena-chengdu-48-hours` |
| Creator footprint: all places, colored by trip | `/en/creator/lena-on-the-line` |
| Creators | `/en/creators` |
| Search: names in English, Spanish, French and Chinese, with or without accents and spaces ("xian", "hongkong"); a province lists its cities | `/en/search?q=panda` |
| Privacy policy: what is stored, for how long, which companies are involved, how to delete it | `/en/privacy` |

Sample videos have no YouTube id, so the video page runs a simulated timeline (play,
10× / 30×, scrub) to show the map following along. When a video has a real
`youtubeVideoId`, the page loads YouTube's official embedded player instead and the
map follows the real playback time.

## Project layout

```
src/lib/data.ts         data access: reads MongoDB Atlas (database travelhub) and keeps it in memory
src/lib/i18n.ts         interface text in en / es / fr
src/lib/search.ts       matching and ranking, in the browser; the search page downloads /en/search/data.json (made by searchData.ts)
src/app/[lang]/...      pages
src/components/         map (MapLibre), video route player, cards
scripts/fetch-city-images.mjs  runs before each build: downloads city and sight photos, makes small copies for cards (public/small)
pipeline/               YouTube fetch + route extraction scripts (Python)
pipeline/gemini-job/    Railway one-off jobs (Gemini, geocode, avatars; JOB=upsert writes to MongoDB)
db/schema.sql           Postgres + PostGIS schema for production
```

## Adding real videos (pipeline)

1. `YOUTUBE_API_KEY=... python3 pipeline/youtube_fetch.py --channel UC...` saves the
   channel's latest uploads (metadata only; videos are never downloaded).
2. `python3 pipeline/extract_routes.py --videos data/pipeline/videos_UC....json` reads
   chapter timestamps and matches them to sights. Add `--llm` to have Claude read the
   title and description too (`pip install -r pipeline/requirements.txt`, then
   `ant auth login` or set `ANTHROPIC_API_KEY`). Try it with no keys:
   `python3 pipeline/extract_routes.py --demo --dry-run`.
3. Proposed stops are written as `pending`. An editor checks them against the video
   before they appear on the site (an admin review screen is the next thing to build).
4. To read shop signs and other on-screen text, `GEMINI_API_KEY=... node
   pipeline/gemini-job/gemini_video.mjs <youtube-url>` has Gemini watch the public video and prints
   the stops it sees, with names and sign text, as JSON (Node 22, nothing to install).
   On Railway it runs as a separate one-off service, `gemini-job`, with root directory
   `pipeline/gemini-job` (its own `railway.json`): no public domain, never restarts, and it reads the key
   through a reference to the web service's `GEMINI_API_KEY`. The website never calls Gemini.
   Video is read at low media resolution by default (`MEDIA_RESOLUTION`, set to
   `MEDIA_RESOLUTION_MEDIUM` or `_HIGH` only if a sign is too small to read). The job sends
   nothing unless `VIDEO_URL` is set on the service, so a redeploy never re-runs a video by itself.

## Keys and services needed before launch

| What | Why | Where it goes |
|---|---|---|
| YouTube Data API key | fetch real videos' titles, descriptions, chapters | `YOUTUBE_API_KEY` |
| Claude API access | extract routes from descriptions | `ANTHROPIC_API_KEY` or `ant auth login` |
| Postgres + PostGIS | real data store once videos are added regularly | `db/schema.sql` |
| List of real creator channels | the content itself; ask creators before featuring them | MongoDB `creators` collection |

## Deploy on Railway

All site data (provinces, cities, sights, creators, trips, videos, video stops and the
city photo list) lives only in MongoDB Atlas, database `travelhub`, one collection each;
there is no JSON copy in the repository. The web service needs `MONGODB_URI` in its
**Variables** tab, for both the build and the running site. Pages refresh from Mongo
within about an hour of a change (each page is rebuilt hourly), or right away on the next deploy.

To add or change records, commit `pipeline/gemini-job/upserts/<name>.json`
(`{"cities": [...], "pois": [...], ...}`, each record with its `id`), set `JOB=upsert` and
`UPSERT_FILE=<name>.json` on the `gemini-job` service, and deploy it. New records go to
the end of each list (`order`); existing ones keep their place.

1. In Railway, **New Project → Deploy from GitHub repo** and pick this repository.
2. Railway reads `railway.json`: it builds with Railpack (installs with npm, then `npm run build`)
   on Node 22 (`engines` in `package.json`, `.nvmrc`), starts with `npm run start`
   (`next start -H 0.0.0.0`, which listens on the `PORT` Railway sets), and waits for
   `/en` to answer before switching traffic over.
3. Open the service's **Settings → Networking** and click **Generate Domain** to get a
   public `*.up.railway.app` address. Visiting `/` redirects to `/en`, `/es` or `/fr`.

Every push to `main` deploys again. Optional service variables (**Variables** tab):

| Variable | Effect |
|---|---|
| `NEXT_PUBLIC_TILE_URL` | Optional. Unset: OpenFreeMap vector tiles (free, no key) with place names in the page's language. A raster tile URL uses that provider instead; `none` shows only the land outline. It is built into the pages, so redeploy after changing it. |
| `NEXT_TELEMETRY_DISABLED=1` | Turns off Next.js's anonymous build telemetry. |

The pipeline keys (`YOUTUBE_API_KEY`, `ANTHROPIC_API_KEY`) are not used by the website,
so don't add them to the Railway service.

Other hosts work too: Vercel detects Next.js on its own, and any Node 22 host can run
`npm ci && npm run build && npm start`. When videos are added regularly, move the data
to a managed Postgres with PostGIS (`db/schema.sql`); Railway, Neon and Supabase all offer one.
Note that YouTube embeds and most Western map tile servers are blocked inside mainland
China; the audience here is travelers planning before they go.
