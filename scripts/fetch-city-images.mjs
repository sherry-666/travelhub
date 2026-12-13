// Downloads one free-licence photo per city from Wikimedia Commons before `next build`.
// The list (file name, author, licence) is the MongoDB collection city_images (MONGODB_URI) and the credits
// are shown on each city page and on /[lang]/credits.
// Photos are saved to public/cities/<city>.jpg (960px wide) and served from this site.
// A failed download is skipped: the city tile then shows its coloured placeholder.
import fs from 'node:fs/promises';
import path from 'node:path';
import { MongoClient } from 'mongodb';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not set: the city photo list is in MongoDB (see .env.example).');
const mongo = await new MongoClient(process.env.MONGODB_URI).connect();
const list = Object.fromEntries(
  (await mongo.db('travelhub').collection('city_images').find({}, { projection: { _id: 0 } }).toArray()).map((img) => [img.id, img]),
);
await mongo.close();
const outDir = path.join(root, 'public/cities');
await fs.mkdir(outDir, { recursive: true });

const UA = 'GoChinaSiteBuild/1.0 (city photo download at build time; https://commons.wikimedia.org)';
const WIDTH = 960;
let sharp = null;
try { sharp = (await import('sharp')).default; } catch { /* optional: keep Commons' JPEG as is */ }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA }, redirect: 'follow', signal: AbortSignal.timeout(30000) });
      if (res.ok) return Buffer.from(await res.arrayBuffer());
      if (res.status === 404) throw new Error('404');
      console.log(`  HTTP ${res.status}, retrying`);
    } catch (e) {
      if (String(e.message) === '404' || attempt === 3) throw e;
    }
    await sleep(1500 * attempt);
  }
  throw new Error('failed');
}

let ok = 0, failed = 0, kept = 0;
for (const [city, img] of Object.entries(list)) {
  const out = path.join(outDir, `${city}.jpg`);
  try { await fs.access(out); kept++; continue; } catch { /* not yet downloaded */ }
  const name = img.file.replace(/^File:/, '');
  const url = `https://commons.wikimedia.org/w/index.php?title=Special:FilePath/${encodeURIComponent(name)}&width=${WIDTH}`;
  try {
    let buf = await get(url);
    if (sharp) buf = await sharp(buf).resize({ width: WIDTH, withoutEnlargement: true }).jpeg({ quality: 74, mozjpeg: true }).toBuffer();
    await fs.writeFile(out, buf);
    ok++;
    console.log(`city-images: ${city} ok (${Math.round(buf.length / 1024)} KB)`);
  } catch (e) {
    failed++;
    console.log(`city-images: ${city} skipped (${e.message})`);
  }
  await sleep(400);
}
console.log(`city-images: ${ok} downloaded, ${kept} already there, ${failed} skipped`);
