const mongoose = require('mongoose');

// One Telegram login = one Account. The `session` string is GramJS's
// StringSession output — it IS the login, so treat this collection like
// a credential store.
//
// `owner` scopes the account to one access key's namespace: a user only ever
// sees accounts whose owner matches the ownerId their key unlocked.
const accountSchema = new mongoose.Schema(
  {
    owner: { type: String, required: true, index: true }, // ownerId from AccessKey
    phone: { type: String, required: true },
    session: { type: String, required: true },
    userId: { type: String },
    username: { type: String },
    firstName: { type: String },
    lastName: { type: String },
    avatarDataUrl: { type: String }, // small cached profile photo, base64
    lastSeenAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// A phone is unique within one owner's namespace, but two different users may
// each add the same number to their own space.
accountSchema.index({ owner: 1, phone: 1 }, { unique: true });

module.exports = mongoose.model('Account', accountSchema);
