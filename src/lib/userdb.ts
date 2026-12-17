import 'server-only';
import { ObjectId, type Collection } from 'mongodb';
import { db } from './mongo';
import { getCity, getCreator, getPoi, getVideo } from './data';
import { MAX_FAVS, MAX_NOTE, momentId, validVisitedAt, type Fav, type Fp, type TargetType, type TripState, TARGET_TYPES } from './trip';

// Private, per-user data in MongoDB "travelhub". Two new collections, never mixed with site data:
//   favorites        { userId, targetType, targetId, cityId, videoId, creatorId, poiId, timestampSec, createdAt }
//   user_footprints  { userId, cityId, status, isFavourite, visitedAt, note, stampUnlockedAt, createdAt, updatedAt }
// userId is the Auth.js user's id (hex string). Every function takes the id from the server-side
// session (src/auth.ts currentUser), never from the request body.

type FavDoc = {
  userId: string; targetType: TargetType; targetId: string; cityId: string;
  videoId: string | null; creatorId: string | null; poiId: string | null; timestampSec: number | null; createdAt: Date;
};
type FpDoc = {
  userId: string; cityId: string; status: Fp['status']; isFavourite: boolean;
  visitedAt: string | null; note: string | null; stampUnlockedAt: Date | null; createdAt: Date; updatedAt: Date;
};

async function cols() {
  const d = await db();
  return { favs: d.collection<FavDoc>('favorites'), fps: d.collection<FpDoc>('user_footprints'), d };
}

let indexed: Promise<unknown> | null = null;
/** Creates the indexes once per server process (idempotent; see scripts/init-user-indexes.mjs). */
export function ensureIndexes() {
  indexed ??= (async () => {
    const { favs, fps, d } = await cols();
    await Promise.all([
      favs.createIndex({ userId: 1, targetType: 1, targetId: 1 }, { unique: true, name: 'user_target_unique' }),
      favs.createIndex({ userId: 1, createdAt: -1 }, { name: 'user_recent' }),
      fps.createIndex({ userId: 1, cityId: 1 }, { unique: true, name: 'user_city_unique' }),
      d.collection('accounts').createIndex({ provider: 1, providerAccountId: 1 }, { unique: true, name: 'provider_account_unique' }),
      d.collection('accounts').createIndex({ userId: 1 }, { name: 'user' }),
      d.collection('sessions').createIndex({ sessionToken: 1 }, { unique: true, name: 'token_unique' }),
      d.collection('sessions').createIndex({ expires: 1 }, { expireAfterSeconds: 0, name: 'expires_ttl' }),
    ]);
  })().catch((e) => { indexed = null; throw e; });
  return indexed;
}

const toFav = (x: FavDoc): Fav => ({
  type: x.targetType, id: x.targetId, cityId: x.cityId, at: x.createdAt.getTime(),
  ...(x.videoId ? { videoId: x.videoId } : {}), ...(x.creatorId ? { creatorId: x.creatorId } : {}),
  ...(x.poiId ? { poiId: x.poiId } : {}), ...(x.timestampSec != null ? { sec: x.timestampSec } : {}),
});
const toFp = (x: FpDoc): Fp => ({
  cityId: x.cityId, status: x.status, fav: x.isFavourite, at: x.updatedAt.getTime(),
  visitedAt: x.visitedAt, note: x.note, stampAt: x.stampUnlockedAt ? x.stampUnlockedAt.getTime() : null,
});

export async function loadState(userId: string): Promise<TripState> {
  await ensureIndexes();
  const { favs, fps } = await cols();
  const [a, b] = await Promise.all([
    favs.find({ userId }, { projection: { _id: 0 } }).sort({ createdAt: 1 }).limit(MAX_FAVS).toArray(),
    fps.find({ userId }, { projection: { _id: 0 } }).toArray(),
  ]);
  return { favs: a.map(toFav), fps: b.map(toFp) };
}

/** Checks a save against the site's data and fills in its city, video and creator from there.
 *  Call `await loadData()` first. Returns null if the target does not exist. */
export function resolveTarget(type: unknown, id: unknown, sec?: unknown, poiId?: unknown): Omit<Fav, 'at'> | null {
  if (typeof type !== 'string' || !(TARGET_TYPES as readonly string[]).includes(type) || typeof id !== 'string' || id.length > 200) return null;
  switch (type as TargetType) {
    case 'city': return getCity(id) ? { type: 'city', id, cityId: id } : null;
    case 'place': { const p = getPoi(id); return p ? { type: 'place', id, cityId: p.cityId } : null; }
    case 'creator': return getCreator(id) ? { type: 'creator', id, cityId: '', creatorId: id } : null;
    case 'video': {
      const v = getVideo(id);
      return v ? { type: 'video', id, cityId: v.cityIds[0] ?? '', videoId: id, creatorId: v.creatorId } : null;
    }
    case 'moment': {
      // id is the video id here; the saved item's id becomes "<videoId>@<second>".
      const v = getVideo(id);
      const s = typeof sec === 'number' ? Math.floor(sec) : NaN;
      if (!v || !Number.isFinite(s) || s < 0 || (v.durationSec > 0 && s > v.durationSec + 5)) return null;
      const p = typeof poiId === 'string' && poiId ? getPoi(poiId) : undefined;
      if (typeof poiId === 'string' && poiId && !p) return null;
      return { type: 'moment', id: momentId(id, s), cityId: p?.cityId ?? v.cityIds[0] ?? '', videoId: id, creatorId: v.creatorId, sec: s, ...(p ? { poiId: p.id } : {}) };
    }
  }
}

/** A footprint patch's fields, checked. Returns null if anything is malformed. */
export function cleanFpPatch(body: Record<string, unknown>) {
  const out: { want?: boolean; been?: boolean; fav?: boolean; visitedAt?: string | null; note?: string | null } = {};
  for (const k of ['want', 'been', 'fav'] as const) {
    if (body[k] === undefined) continue;
    if (typeof body[k] !== 'boolean') return null;
    out[k] = body[k] as boolean;
  }
  if (body.want === true && body.been === true) return null;
  if (body.visitedAt !== undefined) {
    if (body.visitedAt === null || body.visitedAt === '') out.visitedAt = null;
    else if (validVisitedAt(body.visitedAt)) out.visitedAt = body.visitedAt;
    else return null;
  }
  if (body.note !== undefined) {
    if (body.note === null) out.note = null;
    else if (typeof body.note === 'string') out.note = body.note.trim().slice(0, MAX_NOTE) || null;
    else return null;
  }
  return out;
}

/** Writes the difference between two states for this user. Returns the cities whose stamp this
 *  write unlocked for the first time (guarded in the database, so a stamp unlocks only once). */
export async function writeDiff(userId: string, before: TripState, after: TripState): Promise<string[]> {
  const { favs, fps } = await cols();
  const key = (f: { type: string; id: string }) => `${f.type}\u0000${f.id}`;
  const was = new Map(before.favs.map((f) => [key(f), f]));
  const now = new Map(after.favs.map((f) => [key(f), f]));
  const removed = [...was.values()].filter((f) => !now.has(key(f)));
  const added = [...now.values()].filter((f) => !was.has(key(f)));
  if (removed.length) {
    await favs.deleteMany({ userId, $or: removed.map((f) => ({ targetType: f.type, targetId: f.id })) });
  }
  if (added.length) {
    const count = await favs.countDocuments({ userId });
    const room = Math.max(0, MAX_FAVS - count);
    const docs: FavDoc[] = added.slice(0, room).map((f) => ({
      userId, targetType: f.type, targetId: f.id, cityId: f.cityId, videoId: f.videoId ?? null, creatorId: f.creatorId ?? null,
      poiId: f.poiId ?? null, timestampSec: f.sec ?? null, createdAt: new Date(f.at),
    }));
    // Duplicates (the same item saved twice at once) are refused by the unique index and skipped.
    if (docs.length) await favs.insertMany(docs, { ordered: false }).catch((e) => { if (e?.code !== 11000 && !e?.writeErrors) throw e; });
  }
  const oldFp = new Map(before.fps.map((f) => [f.cityId, f]));
  const unlocked: string[] = [];
  for (const fp of after.fps) {
    const o = oldFp.get(fp.cityId);
    if (o && o.status === fp.status && o.fav === fp.fav && (o.visitedAt ?? null) === (fp.visitedAt ?? null) && (o.note ?? null) === (fp.note ?? null)) continue;
    const t = new Date();
    await fps.updateOne({ userId, cityId: fp.cityId }, {
      $set: { status: fp.status, isFavourite: fp.fav, visitedAt: fp.visitedAt ?? null, note: fp.note ?? null, updatedAt: t },
      $setOnInsert: { userId, cityId: fp.cityId, stampUnlockedAt: null, createdAt: t },
    }, { upsert: true });
    if (fp.status === 'been') {
      const r = await fps.updateOne({ userId, cityId: fp.cityId, stampUnlockedAt: null }, { $set: { stampUnlockedAt: t } });
      if (r.modifiedCount === 1) unlocked.push(fp.cityId);
    }
  }
  return unlocked;
}

/** Deletes the user's account, sign-in links, sessions, saved items and footprint. */
export async function deleteAccount(userId: string) {
  const { favs, fps, d } = await cols();
  const oid = ObjectId.isValid(userId) ? new ObjectId(userId) : null;
  await Promise.all([
    favs.deleteMany({ userId }),
    fps.deleteMany({ userId }),
    ...(oid ? [
      d.collection('accounts').deleteMany({ userId: oid }),
      d.collection('sessions').deleteMany({ userId: oid }),
      (d.collection('users') as Collection).deleteOne({ _id: oid }),
    ] : []),
  ]);
}
