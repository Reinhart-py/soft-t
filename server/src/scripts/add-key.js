// Issue an access key. Run once per person you want to give access to.
//
//   node src/scripts/add-key.js "their-secret-key" "Label (e.g. Alex)"
//
// Stores only a bcrypt hash + a random ownerId. The raw key is shown once here
// so you can pass it to them; it is never saved anywhere.
require('dotenv').config();
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const AccessKey = require('../models/AccessKey');

async function main() {
  const key = process.argv[2];
  const label = process.argv[3] || '';
  if (!key) {
    console.error('Usage: node src/scripts/add-key.js "secret-key" "label"');
    process.exit(1);
  }
  if (!process.env.MONGO_URI) {
    console.error('MONGO_URI not set. Copy .env.example to .env first.');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);

  const ownerId = crypto.randomBytes(12).toString('hex');
  const keyHash = bcrypt.hashSync(key, 12);
  await AccessKey.create({ _id: ownerId, keyHash, label });

  console.log('\nAccess key issued.');
  console.log('  label   :', label || '(none)');
  console.log('  ownerId :', ownerId);
  console.log('  key     :', key, '  <-- give this to the person; it is not stored');
  console.log('\nThey can now unlock the app with that key and manage their own accounts.\n');

  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
