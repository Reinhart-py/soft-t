const { getSettings } = require('../models/Settings');

// The browser "login" to this app is a single boolean on the server session:
// did the caller present the correct access key? There are no user accounts —
// the key is a private-access gate, nothing more.
//
// Inactivity expiry: every authed request stamps `lastActivity`. If the gap
// since the previous request exceeds the configured timeout, the session is
// destroyed and the caller is treated as locked out. The Telegram logins in
// Mongo are NOT touched by this — only the browser session expires.
async function requireUnlock(req, res, next) {
  if (!req.session || !req.session.unlocked) {
    return res.status(401).json({ error: 'locked' });
  }

  const now = Date.now();
  const last = req.session.lastActivity || now;

  let timeoutMin = 0;
  try {
    timeoutMin = (await getSettings()).sessionTimeoutMinutes || 0;
  } catch (e) {
    timeoutMin = 0;
  }

  // 0 (the default) means never auto-lock. Only enforce when a positive
  // inactivity window is set in Settings.
  if (timeoutMin > 0 && now - last > timeoutMin * 60 * 1000) {
    return req.session.destroy(() => {
      res.status(401).json({ error: 'expired' });
    });
  }

  req.session.lastActivity = now;
  next();
}

module.exports = { requireUnlock };
