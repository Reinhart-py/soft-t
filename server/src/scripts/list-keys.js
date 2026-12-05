// List issued access keys (labels + ownerIds, never the raw keys).
//   node src/scripts/list-keys.js
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });
const mongoose = require('mongoose');
const AccessKey = require('../models/AccessKey');
const { DEFAULT_URI } = require('../db');

const MONGO_URI = process.env.MONGO_URI || DEFAULT_URI;

async function main() {
  await mongoose.connect(MONGO_URI);
  const keys = await AccessKey.find().sort({ createdAt: 1 });
  if (keys.length === 0) {
    console.log('No keys issued yet. Add one with: node src/scripts/add-key.js "key" "label"');
  } else {
    keys.forEach((k) => {
      console.log(`${k._id}  ${k.label || '(no label)'}  last unlock: ${k.lastUnlockAt || 'never'}`);
    });
  }
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
