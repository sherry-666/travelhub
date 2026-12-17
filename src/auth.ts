import 'server-only';
import NextAuth from 'next-auth';
import Google from 'next-auth/providers/google';
import Facebook from 'next-auth/providers/facebook';
import { MongoDBAdapter } from '@auth/mongodb-adapter';
import { DB_NAME, mongoClient } from '@/lib/mongo';

// Sign-in with Google and Facebook (Auth.js v5), stored in MongoDB "travelhub"
// (collections users, accounts, sessions). Setup: docs/auth-setup.md.
//
// Sign-in turns itself off unless AUTH_SECRET, MONGODB_URI and at least one provider's id and
// secret are set, so the rest of the site keeps working without any keys. Turned off, the
// /api/auth routes answer 404 and the header menu offers no sign-in.

const env = process.env;
const has = (...keys: string[]) => keys.every((k) => !!env[k]?.trim());

export type ProviderId = 'google' | 'facebook';
const providers = [
  ...(has('AUTH_GOOGLE_ID', 'AUTH_GOOGLE_SECRET') ? [{ id: 'google' as const, p: Google }] : []),
  ...(has('AUTH_FACEBOOK_ID', 'AUTH_FACEBOOK_SECRET') ? [{ id: 'facebook' as const, p: Facebook }] : []),
];

export const authProviders: ProviderId[] = providers.map((x) => x.id);
export const authEnabled = has('AUTH_SECRET', 'MONGODB_URI') && providers.length > 0;

const nextAuth = authEnabled
  ? NextAuth({
    adapter: MongoDBAdapter(() => mongoClient(), { databaseName: DB_NAME }),
    providers: providers.map((x) => x.p),
    // Sessions live in the database, so signing out or deleting the account ends them at once.
    session: { strategy: 'database', maxAge: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24 },
    trustHost: true,
    // Errors (for example an email already used with the other provider) show on the account page.
    pages: { signIn: '/account', error: '/account' },
    callbacks: {
      session({ session, user }) {
        if (session.user) session.user.id = user.id;
        return session;
      },
    },
  })
  : null;

export const handlers = nextAuth?.handlers ?? null;

export type SessionUser = { id: string; name: string | null; image: string | null };

/** The signed-in user for this request, read from the session cookie on the server only. */
export async function currentUser(): Promise<SessionUser | null> {
  if (!nextAuth) return null;
  const s = await nextAuth.auth();
  const u = s?.user;
  if (!u?.id) return null;
  return { id: u.id, name: u.name ?? null, image: u.image ?? null };
}
