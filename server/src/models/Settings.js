const crypto = require('crypto');
const mongoose = require('mongoose');

// Singleton document holding runtime settings that live in the database, so
// nothing has to be re-entered on each restart or redeploy:
//  - sessionSecret: signs the browser login cookie. Generated once, kept here.
//  - sessionTimeoutMinutes: inactivity auto-lock. 0 = never lock (the default;
//    Telegram already expires its own device logins). Editable in the UI.
const settingsSchema = new mongoose.Schema(
  {
    _id: { type: String, default: 'app' },
    sessionSecret: { type: String },
    sessionTimeoutMinutes: { type: Number, default: 0, min: 0, max: 10080 },
  },
  { timestamps: true }
);

const Settings = mongoose.model('Settings', settingsSchema);

async function getSettings() {
  let doc = await Settings.findById('app');
  if (!doc) doc = await Settings.create({ _id: 'app' });
  return doc;
}

// The cookie-signing secret. Prefer an explicit env var (handy when a host
// injects one), otherwise generate a strong secret once and persist it so
// logins survive restarts without anyone configuring anything.
async function getSessionSecret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  const doc = await getSettings();
  if (!doc.sessionSecret) {
    doc.sessionSecret = crypto.randomBytes(48).toString('hex');
    await doc.save();
  }
  return doc.sessionSecret;
}

module.exports = { Settings, getSettings, getSessionSecret };
