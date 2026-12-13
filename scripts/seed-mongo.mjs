// Load data/seed/*.json into MongoDB (database "travelhub", one collection per file).
//
//   MONGODB_URI=... node scripts/seed-mongo.mjs          # upsert every record, report changes
//   MONGODB_URI=... node scripts/seed-mongo.mjs --prune  # also delete records missing from the files
//
// Records keep their JSON shape. _id is the record's id (video_stops: "<videoId>#<seq>"),
// and `order` keeps the file's order, which the site uses for lists such as cities.
// Safe to run again: it only writes what changed. The site reads Mongo through an
// hourly cache, so new data shows within an hour (or right after a redeploy).
import fs from 'node:fs/promises';
import path from 'node:path';
import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error('Set MONGODB_URI first.');
  process.exit(1);
}
const prune = process.argv.includes('--prune');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const FILES = ['provinces', 'cities', 'pois', 'creators', 'trips', 'videos', 'video_stops'];
const keyOf = (name, r) => (name === 'video_stops' ? `${r.videoId}#${r.seq}` : r.id);

const client = await new MongoClient(uri).connect();
try {
  const db = client.db('travelhub');
  for (const name of FILES) {
    const records = JSON.parse(await fs.readFile(path.join(root, 'data/seed', `${name}.json`), 'utf8'));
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
    console.log(`${name}: ${records.length} in file, ${res.upsertedCount} added, ${res.modifiedCount} updated` +
      (extra ? (prune ? `, ${removed} removed` : `, ${extra} only in Mongo (run with --prune to remove)`) : ''));
  }
  await db.collection('pois').createIndex({ cityId: 1 });
  await db.collection('videos').createIndex({ creatorId: 1 });
  await db.collection('video_stops').createIndex({ videoId: 1, seq: 1 });
  await db.collection('video_stops').createIndex({ poiId: 1 });
} finally {
  await client.close();
}
