// Migration script to convert legacy user.refreshToken (sha256 hash) into sessions array entries.
// Usage: set DATABASE in env (config.env) and run: node scripts/migrate_legacy_refresh_tokens.js

const { MongoClient } = require('mongodb');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '..', 'config.env') });

async function run() {
  const uri = process.env.DATABASE;
  if (!uri) {
    console.error('DATABASE env var not set in config.env');
    process.exit(1);
  }

  const client = new MongoClient(uri, { useNewUrlParser: true, useUnifiedTopology: true });
  try {
    await client.connect();
    console.log('Connected to MongoDB');
    const db = client.db();
    const users = db.collection('users');

    // Find users with legacy refreshToken field
    const cursor = users.find({ refreshToken: { $exists: true, $ne: null } });
    let count = 0;
    while (await cursor.hasNext()) {
      const doc = await cursor.next();
      const legacyHash = doc.refreshToken;
      if (!legacyHash) continue;

      const session = {
        tokenHash: legacyHash,
        createdAt: doc.refreshTokenIssuedAt || new Date(),
        lastUsedAt: doc.refreshTokenIssuedAt || new Date(),
        ip: null,
        userAgent: null
      };

      // If sessions array exists, push; otherwise set
      const update = {
        $push: { sessions: session },
        $unset: { refreshToken: "", refreshTokenIssuedAt: "" }
      };

      await users.updateOne({ _id: doc._id }, update);
      count++;
    }

    console.log(`Migrated ${count} users to sessions array.`);
  } catch (err) {
    console.error('Migration failed:', err);
  } finally {
    await client.close();
  }
}

run();
