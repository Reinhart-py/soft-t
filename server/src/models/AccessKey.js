const mongoose = require('mongoose');

// One document per issued access key. The raw key is never stored — only a
// bcrypt hash. Each key owns a private namespace (`_id`, the ownerId) that all
// of that user's Telegram accounts are scoped to. Hand a key to a friend and
// they get their own isolated space; they can't see anyone else's accounts.
//
// apiId/apiHash are this owner's own Telegram API credentials (from
// my.telegram.org), entered in the app's Settings. They're optional per-person;
// if unset, the server falls back to the TELEGRAM_API_* environment variables.
const accessKeySchema = new mongoose.Schema(
  {
    _id: { type: String }, // ownerId (random); set at creation
    keyHash: { type: String, required: true },
    label: { type: String, default: '' },
    apiId: { type: Number },
    apiHash: { type: String },
    lastUnlockAt: { type: Date },
  },
  { timestamps: true, _id: false }
);

module.exports = mongoose.model('AccessKey', accessKeySchema);
