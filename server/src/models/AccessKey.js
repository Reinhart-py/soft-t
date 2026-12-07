const mongoose = require('mongoose');

// Per-owner profile. The ownerId (`_id`) is derived from the person's license
// key, and all of that owner's Telegram accounts are scoped to it, so each
// person has an isolated space. Access control itself lives in the Jules
// licensing system (see licensing.js) — this doc just holds the owner's own
// Telegram API credentials.
//
// apiId/apiHash are this owner's Telegram API credentials (from my.telegram.org),
// entered in the app's Settings. Optional per-person; if unset, the server falls
// back to the TELEGRAM_API_* environment variables. keyHash is legacy (kept for
// migrated rows) and no longer used for unlock.
const accessKeySchema = new mongoose.Schema(
  {
    _id: { type: String }, // ownerId, derived from the license key
    keyHash: { type: String },
    label: { type: String, default: '' },
    apiId: { type: Number },
    apiHash: { type: String },
    // Chat-list visibility. Private chats are always shown; groups and channels
    // are hidden until the owner turns them on in Settings.
    showGroups: { type: Boolean, default: false },
    showChannels: { type: Boolean, default: false },
    lastUnlockAt: { type: Date },
  },
  { timestamps: true, _id: false }
);

module.exports = mongoose.model('AccessKey', accessKeySchema);
