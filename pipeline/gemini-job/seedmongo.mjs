// JOB=seedmongo: load the site's data/seed/*.json into MongoDB (database "travelhub").
// Same as scripts/seed-mongo.mjs in the website, but runs on Railway, where MONGODB_URI
// is set (reference it from the web service). This service only sees pipeline/gemini-job,
// so the JSON files are read from the public GitHub repo at SEED_REF (a commit, default main).
// Upserts every record (_id = id; video_stops "<videoId>#<seq>"; `order` = position in the
// file). SEED_PRUNE=1 also deletes records that are no longer in the files.
import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI is not set on this service");
const ref = process.env.SEED_REF || "main";
const prune = process.env.SEED_PRUNE === "1";
const base = `https://raw.githubusercontent.com/sherry-666/travelhub/${ref}/data/seed`;
const FILES = ["provinces", "cities", "pois", "creators", "trips", "videos", "video_stops"];
const keyOf = (name, r) => (name === "video_stops" ? `${r.videoId}#${r.seq}` : r.id);

const client = await new MongoClient(uri).connect();
try {
  const db = client.db("travelhub");
  console.log(`seedmongo: reading ${base}`);
  for (const name of FILES) {
    const res0 = await fetch(`${base}/${name}.json`);
    if (!res0.ok) throw new Error(`${name}.json: HTTP ${res0.status}`);
    const records = await res0.json();
    const ids = records.map((r) => keyOf(name, r));
    if (new Set(ids).size !== ids.length) throw new Error(`${name}.json has duplicate ids`);
    const col = db.collection(name);
    const res = records.length
      ? await col.bulkWrite(records.map((r, order) => ({
          replaceOne: { filter: { _id: keyOf(name, r) }, replacement: { ...r, order }, upsert: true },
        })))
      : { upsertedCount: 0, modifiedCount: 0 };
    const extra = await col.countDocuments({ _id: { $nin: ids } });
    let removed = 0;
    if (prune && extra) removed = (await col.deleteMany({ _id: { $nin: ids } })).deletedCount;
    const total = await col.countDocuments();
    console.log(`seedmongo: ${name}: ${records.length} in file, ${res.upsertedCount} added, ${res.modifiedCount} updated, ${total} in Mongo` +
      (extra ? (prune ? `, ${removed} removed` : `, ${extra} only in Mongo`) : ""));
  }
  await db.collection("pois").createIndex({ cityId: 1 });
  await db.collection("videos").createIndex({ creatorId: 1 });
  await db.collection("video_stops").createIndex({ videoId: 1, seq: 1 });
  await db.collection("video_stops").createIndex({ poiId: 1 });
  console.log("seedmongo: done");
} finally {
  await client.close();
}
