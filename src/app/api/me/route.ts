import type { NextRequest } from 'next/server';
import { authInfo, checkWrite, json, signedIn } from '@/lib/meApi';
import { deleteAccount, loadState } from '@/lib/userdb';

// The signed-in user's profile, saved items and footprint. Private: never cached.
export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await signedIn().catch(() => null);
  if (!user) return json({ ...authInfo(), user: null, state: null });
  const state = await loadState(user.id);
  return json({ ...authInfo(), user: { name: user.name, image: user.image }, state });
}

/** Deletes the account and everything saved with it. */
export async function DELETE(req: NextRequest) {
  const bad = checkWrite(req);
  if (bad) return bad;
  const user = await signedIn();
  if (!user) return json({ error: 'signed_out' }, 401);
  await deleteAccount(user.id);
  return json({ ok: true });
}
