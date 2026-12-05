const mongoose = require('mongoose');

// One document per issued access key. The raw key is never stored — only a
// bcrypt hash. Each key owns a private namespace (`_id`, the ownerId) that all
// of that user's Telegram accounts are scoped to. Hand a key to a friend and
// they get their own isolated space; they can't see anyone else's accounts.
const accessKeySchema = new mongoose.Schema(
  {
    _id: { type: String }, // ownerId (random); set at creation
    keyHash: { type: String, required: true },
    label: { type: String, default: '' },
    lastUnlockAt: { type: Date },
  },
  { timestamps: true, _id: false }
);

module.exports = mongoose.model('AccessKey', accessKeySchema);
