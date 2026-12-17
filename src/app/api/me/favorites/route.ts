import type { NextRequest } from 'next/server';
import { loadData } from '@/lib/data';
import { checkWrite, json, readJson, signedIn } from '@/lib/meApi';
import { loadState, resolveTarget, writeDiff } from '@/lib/userdb';
import { setSaved } from '@/lib/trip';

export const dynamic = 'force-dynamic';

/** Save or unsave one item: { type, id, on, sec?, poiId? } (for a moment, id is the video id). */
export async function POST(req: NextRequest) {
  const bad = checkWrite(req);
  if (bad) return bad;
  const user = await signedIn();
  if (!user) return json({ error: 'signed_out' }, 401);
  const body = await readJson(req);
  if (!body || typeof body.on !== 'boolean') return json({ error: 'bad_request' }, 400);
  await loadData();
  const item = resolveTarget(body.type, body.id, body.sec, body.poiId);
  if (!item) return json({ error: 'not_found' }, 404);
  const before = await loadState(user.id);
  const after = setSaved(before, item, body.on);
  await writeDiff(user.id, before, after);
  return json({ state: await loadState(user.id) });
}
