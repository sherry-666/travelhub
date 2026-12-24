// JOB=upsert: write records into the site's MongoDB (database "travelhub"), the only
// source of the site's data. Runs on Railway, where MONGODB_URI is set (a reference to
// the web service's variable).
//
// Input: pipeline/gemini-job/upserts/$UPSERT_FILE, a JSON object keyed by collection:
//   { "creators": [...], "cities": [...], "pois": [...], "videos": [...], "video_stops": [...] }
// Collections: provinces, cities, pois, creators, trips, videos, video_stops, city_images, trip_photos, trip_music, poi_images.
// Each record keeps the site's shape (src/lib/types.ts). _id = record.id, or
// "<videoId>#<seq>" for video_stops. An existing record is replaced; a new one is added
// after the others (`order`, which sets list order on the site, e.g. for cities).
// Optional "_delete": { "<collection>": [ids] } removes records by _id (video_stops ids are
// "<videoId>#<seq>") after the upserts, e.g. to drop a stop that was wrong.
// The upserts/ files are one-off inputs, not a copy of the data: delete them once loaded.
// The site shows the change within about an hour (each page is rebuilt hourly), or at once after a redeploy.
import fs from "node:fs/promises";
import path from "node:path";
import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI is not set on this service");
const file = process.env.UPSERT_FILE;
if (!file || file.includes("/") || !file.endsWith(".json")) throw new Error("Set UPSERT_FILE to a .json file name in upserts/");
const COLLECTIONS = ["provinces", "cities", "pois", "creators", "trips", "videos", "video_stops", "city_images", "trip_photos", "trip_music", "poi_images"];
const keyOf = (name, r) => (name === "video_stops" ? `${r.videoId}#${r.seq}` : r.id);

const input = JSON.parse(await fs.readFile(path.join(import.meta.dirname, "upserts", file), "utf8"));
const { _delete: toDelete = {}, ...upserts } = input;
for (const name of [...Object.keys(upserts), ...Object.keys(toDelete)]) if (!COLLECTIONS.includes(name)) throw new Error(`Unknown collection: ${name}`);

const client = await new MongoClient(uri).connect();
try {
  const db = client.db("travelhub");
  for (const [name, records] of Object.entries(upserts)) {
    const ids = records.map((r) => keyOf(name, r));
    if (ids.some((id) => !id || id.startsWith("undefined"))) throw new Error(`${name}: every record needs an id`);
    if (new Set(ids).size !== ids.length) throw new Error(`${name}: duplicate ids in ${file}`);
    const col = db.collection(name);
    const existing = new Map((await col.find({ _id: { $in: ids } }, { projection: { order: 1 } }).toArray()).map((d) => [d._id, d.order]));
    const last = await col.find({ order: { $type: "number" } }).sort({ order: -1 }).limit(1).toArray();
    let next = (last[0]?.order ?? -1) + 1;
    const res = await col.bulkWrite(records.map((r, i) => {
      const { _id, order, ...rec } = r;
      const keep = existing.get(ids[i]);
      return { replaceOne: { filter: { _id: ids[i] }, replacement: { ...rec, order: typeof keep === "number" ? keep : next++ }, upsert: true } };
    }));
    console.log(`upsert ${file}: ${name}: ${res.upsertedCount} added, ${res.modifiedCount} updated, ${records.length - res.upsertedCount - res.modifiedCount} unchanged, ${await col.countDocuments()} in Mongo`);
  }
  for (const [name, ids] of Object.entries(toDelete)) {
    if (!Array.isArray(ids) || ids.some((id) => typeof id !== "string" || !id)) throw new Error(`_delete.${name}: give a list of ids`);
    const res = await db.collection(name).deleteMany({ _id: { $in: ids } });
    console.log(`upsert ${file}: ${name}: ${res.deletedCount} deleted, ${await db.collection(name).countDocuments()} in Mongo`);
  }
  await db.collection("pois").createIndex({ cityId: 1 });
  await db.collection("videos").createIndex({ creatorId: 1 });
  await db.collection("video_stops").createIndex({ videoId: 1, seq: 1 });
  await db.collection("video_stops").createIndex({ poiId: 1 });
  console.log("upsert: done");
} finally {
  await client.close();
}
