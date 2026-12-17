import type { NextRequest } from 'next/server';
import { getCity, loadData } from '@/lib/data';
import { checkWrite, json, readJson, signedIn } from '@/lib/meApi';
import { cleanFpPatch, loadState, writeDiff } from '@/lib/userdb';
import { setFootprint } from '@/lib/trip';

export const dynamic = 'force-dynamic';

/** Change one city's footprint: { cityId, want?, been?, fav?, visitedAt?, note? }. */
export async function POST(req: NextRequest) {
  const bad = checkWrite(req);
  if (bad) return bad;
  const user = await signedIn();
  if (!user) return json({ error: 'signed_out' }, 401);
  const body = await readJson(req);
  const patch = body && cleanFpPatch(body);
  if (!body || !patch || typeof body.cityId !== 'string') return json({ error: 'bad_request' }, 400);
  await loadData();
  if (!getCity(body.cityId)) return json({ error: 'not_found' }, 404);
  const before = await loadState(user.id);
  const { state: after } = setFootprint(before, body.cityId, patch);
  const unlocked = await writeDiff(user.id, before, after);
  return json({ state: await loadState(user.id), newStamp: unlocked.includes(body.cityId) });
}
