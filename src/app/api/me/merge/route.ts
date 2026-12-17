import type { NextRequest } from 'next/server';
import { getCity, loadData } from '@/lib/data';
import { checkWrite, json, readJson, signedIn } from '@/lib/meApi';
import { cleanFpPatch, loadState, resolveTarget, writeDiff } from '@/lib/userdb';
import { MAX_FAVS, setFootprint, setSaved, type TripState } from '@/lib/trip';

export const dynamic = 'force-dynamic';

/** After sign-in: adds what the visitor saved as a guest (sent from their browser) to their
 *  account, skipping anything already saved and anything that no longer exists on the site. */
export async function POST(req: NextRequest) {
  const bad = checkWrite(req);
  if (bad) return bad;
  const user = await signedIn();
  if (!user) return json({ error: 'signed_out' }, 401);
  const body = await readJson(req);
  if (!body || !Array.isArray(body.favs) || !Array.isArray(body.fps)) return json({ error: 'bad_request' }, 400);
  await loadData();
  const before = await loadState(user.id);
  let s: TripState = before;
  const now = Date.now();
  for (const raw of body.favs.slice(0, MAX_FAVS)) {
    if (!raw || typeof raw !== 'object') continue;
    const f = raw as Record<string, unknown>;
    const isMoment = f.type === 'moment';
    const item = resolveTarget(f.type, isMoment ? f.videoId : f.id, f.sec, f.poiId);
    if (!item) continue;
    const at = typeof f.at === 'number' && f.at > 0 && f.at <= now ? f.at : now;
    s = setSaved(s, item, true, at);
  }
  for (const raw of body.fps.slice(0, 500)) {
    if (!raw || typeof raw !== 'object') continue;
    const f = raw as Record<string, unknown>;
    if (typeof f.cityId !== 'string' || !getCity(f.cityId)) continue;
    const cur = s.fps.find((x) => x.cityId === f.cityId);
    const patch = cleanFpPatch({
      ...(f.status === 'been' ? { been: true } : {}),
      ...(f.fav === true ? { fav: true } : {}),
      // The account's own date and note win; the guest's fill only what is empty.
      ...(!cur?.visitedAt && f.visitedAt ? { visitedAt: f.visitedAt } : {}),
      ...(!cur?.note && typeof f.note === 'string' && f.note ? { note: f.note } : {}),
    });
    if (patch && Object.keys(patch).length) s = setFootprint(s, f.cityId, patch, now).state;
  }
  await writeDiff(user.id, before, s);
  return json({ state: await loadState(user.id) });
}
