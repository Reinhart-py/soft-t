const mongoose = require('mongoose');

// Default database. Baked in so a fresh clone is online immediately — unlock
// with your license on any machine and the same accounts are there, no URL to
// enter. This is the shared Atlas cluster; Soft-T uses its own `soft-t`
// database on it. Set MONGO_URI in server/.env to point somewhere else (e.g. a
// local MongoDB or your own cloud cluster) — that always wins over this default.
const DEFAULT_URI =
  'mongodb+srv://julesadmin:gsbbt6UZkJwZEzCZ@julescluster.bojvulk.mongodb.net/soft-t?retryWrites=true&w=majority';

async function connectDb() {
  const uri = process.env.MONGO_URI || DEFAULT_URI;
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  const kind = uri.startsWith('mongodb+srv') ? 'cloud' : 'local';
  console.log(`[db] connected (${kind})`);
}

module.exports = { connectDb, DEFAULT_URI };
