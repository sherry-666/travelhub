import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import { authEnabled, authProviders, currentUser } from '@/auth';

// Helpers for the private /api/me routes. Responses are never cached anywhere (no-store), and
// the user always comes from the server-side session, never from the request.

export const json = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store, max-age=0', Vary: 'Cookie' } });

/** Writes must come from this site's own pages, as JSON (blocks cross-site form posts). */
export function checkWrite(req: NextRequest): NextResponse | null {
  const origin = req.headers.get('origin');
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  let ok = false;
  try { ok = !!origin && !!host && new URL(origin).host === host; } catch { ok = false; }
  if (!ok) return json({ error: 'bad_origin' }, 403);
  if (req.method !== 'DELETE' && !(req.headers.get('content-type') ?? '').includes('application/json')) return json({ error: 'bad_type' }, 415);
  return null;
}

export async function readJson(req: NextRequest): Promise<Record<string, unknown> | null> {
  try {
    const text = await req.text();
    if (text.length > 200_000) return null;
    const v = JSON.parse(text);
    return v && typeof v === 'object' && !Array.isArray(v) ? v : null;
  } catch { return null; }
}

export async function signedIn() {
  if (!authEnabled) return null;
  return currentUser();
}

export const authInfo = () => ({ enabled: authEnabled, providers: authProviders });
