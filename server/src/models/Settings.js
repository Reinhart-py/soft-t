const mongoose = require('mongoose');

// Singleton document holding runtime-configurable settings.
// Currently just the browser-session inactivity timeout, editable from the UI.
const settingsSchema = new mongoose.Schema(
  {
    _id: { type: String, default: 'app' },
    sessionTimeoutMinutes: { type: Number, default: 30, min: 1, max: 10080 },
  },
  { timestamps: true }
);

const Settings = mongoose.model('Settings', settingsSchema);

async function getSettings() {
  let doc = await Settings.findById('app');
  if (!doc) {
    const fallback = parseInt(process.env.DEFAULT_SESSION_TIMEOUT_MINUTES, 10) || 30;
    doc = await Settings.create({ _id: 'app', sessionTimeoutMinutes: fallback });
  }
  return doc;
}

module.exports = { Settings, getSettings };
