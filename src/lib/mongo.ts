import 'server-only';
import { MongoClient } from 'mongodb';

// One connection pool per server process, shared with the site data loader (src/lib/data.ts). Used by sign-in (Auth.js adapter) and the private /api/me routes.
export const DB_NAME = 'travelhub';
const g = globalThis as unknown as { __mongo?: Promise<MongoClient> };

export function mongoClient(): Promise<MongoClient> {
  const uri = process.env.MONGODB_URI;
  if (!uri) return Promise.reject(new Error('MONGODB_URI is not set.'));
  g.__mongo ??= new MongoClient(uri, { maxPoolSize: 5, serverSelectionTimeoutMS: 10_000 }).connect().catch((e) => {
    g.__mongo = undefined; // so that the next call tries to connect again
    throw e;
  });
  return g.__mongo;
}

export const db = async () => (await mongoClient()).db(DB_NAME);
