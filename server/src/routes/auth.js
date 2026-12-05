const express = require('express');
const { validateLicense } = require('../licensing');
const AccessKey = require('../models/AccessKey');

const router = express.Router();

const REASONS = {
  invalid: 'Invalid license.',
  disabled: 'This license has been turned off.',
  expired: 'This license has expired.',
};

// POST /api/auth/unlock  { key }
// The key is a license, validated against the Jules licensing system. Disabled
// or expired licenses are refused here even if the person still has their API
// credentials saved. Owner licenses always pass. On success the browser session
// is bound to that license's private namespace (ownerId), scoping all accounts.
router.post('/unlock', async (req, res) => {
  const { key } = req.body || {};
  if (!key || !key.trim()) return res.status(400).json({ error: 'License key required.' });

  try {
    const v = await validateLicense(key.trim());
    if (!v.ok) {
      return res.status(401).json({ error: REASONS[v.reason] || 'Could not unlock.' });
    }

    // Keep a lightweight per-owner profile doc (holds that owner's API creds).
    await AccessKey.updateOne(
      { _id: v.ownerId },
      { $setOnInsert: { _id: v.ownerId }, $set: { lastUnlockAt: new Date() } },
      { upsert: true }
    );

    req.session.unlocked = true;
    req.session.ownerId = v.ownerId;
    req.session.isOwner = !!v.isOwner;
    req.session.lastActivity = Date.now();

    res.json({ ok: true, owner: !!v.isOwner });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// GET /api/auth/status -> whether this browser session is unlocked.
router.get('/status', (req, res) => {
  res.json({
    unlocked: !!(req.session && req.session.unlocked),
    owner: !!(req.session && req.session.isOwner),
  });
});

// POST /api/auth/lock -> destroy the browser session (manual lock / logout).
router.post('/lock', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

module.exports = router;
