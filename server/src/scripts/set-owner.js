// Mark one of your licenses as an OWNER license (or unmark it). Owner licenses
// always unlock the app — they ignore expiry and the active/disabled flag — so
// you, the owner, can never lock yourself out while revoking others.
//
//   node src/scripts/set-owner.js "your-license-key"        # make it owner
//   node src/scripts/set-owner.js "your-license-key" off    # remove owner
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });
const mongoose = require('mongoose');
const { DEFAULT_URI } = require('../db');

const MONGO_URI = process.env.MONGO_URI || DEFAULT_URI;

async function main() {
  const key = process.argv[2];
  const mode = (process.argv[3] || 'on').toLowerCase();
  if (!key) {
    console.error('Usage: node src/scripts/set-owner.js "<license-key>" [on|off]');
    process.exit(1);
  }
  const isOwner = mode !== 'off';

  await mongoose.connect(MONGO_URI);
  const col = mongoose.connection.useDb('jules-licensing', { useCache: true }).collection('licenses');
  const r = await col.updateOne({ key }, { $set: { isOwner } });

  if (r.matchedCount === 0) {
    console.log('No license found with that key. Issue it in the Jules admin panel first.');
  } else {
    console.log(`Done. isOwner = ${isOwner} for that license.`);
    if (isOwner) console.log('This license now always unlocks, ignoring expiry and the disabled flag.');
  }
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
