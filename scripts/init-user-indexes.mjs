// Creates the indexes for sign-in and saved data in MongoDB "travelhub". Safe to run more than once.
// The site also creates them on first use, so this is only needed to set them up ahead of time.
//
//   MONGODB_URI="mongodb+srv://..." node scripts/init-user-indexes.mjs
//
// It touches only the private collections (users, accounts, sessions, favorites, user_footprints)
// and never reads or changes the site's data collections.
import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error('Set MONGODB_URI first (see .env.example).');
  process.exit(1);
}

const client = await new MongoClient(uri).connect();
try {
  const db = client.db('travelhub');
  const made = await Promise.all([
    db.collection('accounts').createIndex({ provider: 1, providerAccountId: 1 }, { unique: true, name: 'provider_account_unique' }),
    db.collection('accounts').createIndex({ userId: 1 }, { name: 'user' }),
    db.collection('sessions').createIndex({ sessionToken: 1 }, { unique: true, name: 'token_unique' }),
    db.collection('sessions').createIndex({ expires: 1 }, { expireAfterSeconds: 0, name: 'expires_ttl' }),
    db.collection('favorites').createIndex({ userId: 1, targetType: 1, targetId: 1 }, { unique: true, name: 'user_target_unique' }),
    db.collection('favorites').createIndex({ userId: 1, createdAt: -1 }, { name: 'user_recent' }),
    db.collection('user_footprints').createIndex({ userId: 1, cityId: 1 }, { unique: true, name: 'user_city_unique' }),
  ]);
  console.log('Indexes ready:', made.join(', '));
} finally {
  await client.close();
}
