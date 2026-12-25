// Downloads free-licence photos from Wikimedia Commons before `next build`:
// - one per city (MongoDB collection city_images) to public/cities/<city>.jpg, for city tiles and pages;
// - one per place (collection poi_images) to public/places/<poi>.jpg, for the video page's place cards;
// - four per quiz trip (collection trip_photos) to public/trips/<id>.jpg, for the 10-second reveal clip;
// - one music recording per quiz trip (collection trip_music) to public/music/, played under that clip.
// It also makes 560px copies of the city and province photos in public/small/, for cards.
// Each record holds the Commons file name, author and licence; credits are on /[lang]/credits.
// Photos are 960px wide and served from this site. A failed download is skipped: a city tile then
// shows its coloured placeholder, and a trip clip plays without that photo.
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { MongoClient } from 'mongodb';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not set: the city photo list is in MongoDB (see .env.example).');
const mongo = await new MongoClient(process.env.MONGODB_URI).connect();
const db = mongo.db('travelhub');
const read = async (name) => (await db.collection(name).find({}, { projection: { _id: 0 } }).toArray()).map((img) => [img.id, img]);
const jobs = [
  { label: 'city-images', dir: 'public/cities', list: await read('city_images') },
  { label: 'trip-photos', dir: 'public/trips', list: await read('trip_photos') },
  { label: 'place-images', dir: 'public/places', list: await read('poi_images') },
];
const music = (await read('trip_music')).map(([, m]) => m);
await mongo.close();

// Wikimedia asks automatic downloads to say how to reach the site's owner.
const UA = 'GoChinaSiteBuild/1.0 (https://go-china.up.railway.app; photo download at build time)';
const WIDTH = 960;
let sharp = null;
try { sharp = (await import('sharp')).default; } catch { /* optional: keep Commons' JPEG as is */ }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url) {
  for (let attempt = 1; attempt <= 5; attempt++) {
    let wait = 1500 * attempt;
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA }, redirect: 'follow', signal: AbortSignal.timeout(30000) });
      if (res.ok) return Buffer.from(await res.arrayBuffer());
      if (res.status === 404) throw new Error('404');
      // Too many requests: wait as long as Wikimedia says.
      wait = Math.max(wait, Math.min(Number(res.headers.get('retry-after')) || 0, 60) * 1000);
      console.log(`  HTTP ${res.status}, retrying in ${wait / 1000}s`);
    } catch (e) {
      if (String(e.message) === '404' || attempt === 5) throw e;
    }
    await sleep(wait);
  }
  throw new Error('failed');
}

for (const { label, dir, list } of jobs) {
  const outDir = path.join(root, dir);
  await fs.mkdir(outDir, { recursive: true });
  let ok = 0, failed = 0, kept = 0;
  for (const [id, img] of list) {
    const out = path.join(outDir, `${id}.jpg`);
    try { await fs.access(out); kept++; continue; } catch { /* not yet downloaded */ }
    const name = img.file.replace(/^File:/, '');
    const url = `https://commons.wikimedia.org/w/index.php?title=Special:FilePath/${encodeURIComponent(name)}&width=${WIDTH}`;
    try {
      let buf = await get(url);
      if (sharp) buf = await sharp(buf).resize({ width: WIDTH, withoutEnlargement: true }).jpeg({ quality: 74, mozjpeg: true }).toBuffer();
      await fs.writeFile(out, buf);
      ok++;
      console.log(`${label}: ${id} ok (${Math.round(buf.length / 1024)} KB)`);
    } catch (e) {
      failed++;
      console.log(`${label}: ${id} skipped (${e.message})`);
    }
    await sleep(400);
  }
  console.log(`${label}: ${ok} downloaded, ${kept} already there, ${failed} skipped`);
}

// Small copies for cards: public/cities/dali.jpg becomes public/small/cities/dali.webp. Without sharp, or
// when a copy fails, the cards use the full photo (getCityImage in src/lib/cityImages.ts).
if (sharp) {
  let made = 0, bad = 0;
  for (const dir of ['cities', 'provinces', 'creators/covers']) {
    const from = path.join(root, 'public', dir), to = path.join(root, 'public/small', dir);
    await fs.mkdir(to, { recursive: true });
    for (const file of (await fs.readdir(from)).filter((f) => /\.(jpg|webp)$/.test(f))) {
      try {
        await sharp(path.join(from, file)).resize({ width: 560, withoutEnlargement: true }).webp({ quality: 72 }).toFile(path.join(to, file.replace(/\.\w+$/, '.webp')));
        made++;
      } catch (e) {
        bad++;
        console.log(`small-photos: ${dir}/${file} skipped (${e.message})`);
      }
    }
  }
  console.log(`small-photos: ${made} made, ${bad} skipped`);
}

// Music: a 12-second excerpt per trip. With ffmpeg on the build machine the excerpt is cut here, with
// fades, to public/music/<trip>.clip.mp3. Without it the whole recording is kept as <trip>.<ext>
// (Commons' MP3 copy when there is one, so it plays in every browser) and the page starts it at
// the record's `start` second. A failed download is skipped: that trip's clip plays silently.
const musicDir = path.join(root, 'public/music');
await fs.mkdir(musicDir, { recursive: true });
const hasFfmpeg = spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).status === 0;
const have = await fs.readdir(musicDir);
let mOk = 0, mKept = 0, mFailed = 0;
for (const m of music) {
  if (have.some((f) => f.startsWith(`${m.id}.`))) { mKept++; continue; }
  const name = m.file.replace(/^File:/, '').replace(/ /g, '_');
  const ext = path.extname(name).slice(1).toLowerCase();
  const original = `https://commons.wikimedia.org/w/index.php?title=Special:FilePath/${encodeURIComponent(name)}`;
  const md5 = crypto.createHash('md5').update(name).digest('hex');
  const mp3Copy = `https://upload.wikimedia.org/wikipedia/commons/transcoded/${md5[0]}/${md5.slice(0, 2)}/${encodeURIComponent(name)}/${encodeURIComponent(name)}.mp3`;
  try {
    if (hasFfmpeg) {
      const tmp = path.join(musicDir, `.${m.id}.src.${ext}`);
      await fs.writeFile(tmp, await get(original));
      const out = path.join(musicDir, `${m.id}.clip.mp3`);
      const start = String(m.start ?? 0);
      const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', start, '-t', '12', '-i', tmp, '-vn', '-af', 'afade=t=in:d=1,afade=t=out:st=10.5:d=1.5', '-ac', '2', '-b:a', '128k', out]);
      await fs.rm(tmp, { force: true });
      if (r.status !== 0) throw new Error(`ffmpeg: ${String(r.stderr).slice(0, 200)}`);
      console.log(`trip-music: ${m.id} ok (cut with ffmpeg)`);
    } else {
      let buf, outExt = 'mp3';
      if (ext === 'mp3') buf = await get(original);
      else {
        try { buf = await get(mp3Copy); } catch { buf = await get(original); outExt = ext; }
      }
      await fs.writeFile(path.join(musicDir, `${m.id}.${outExt}`), buf);
      console.log(`trip-music: ${m.id} ok (${outExt}, ${Math.round(buf.length / 1024)} KB)`);
    }
    mOk++;
  } catch (e) {
    mFailed++;
    console.log(`trip-music: ${m.id} skipped (${e.message})`);
  }
  await sleep(400);
}
console.log(`trip-music: ${mOk} downloaded, ${mKept} already there, ${mFailed} skipped${hasFfmpeg ? '' : ' (no ffmpeg: whole recordings kept)'}`);
