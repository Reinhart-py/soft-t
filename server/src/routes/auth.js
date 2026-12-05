const express = require('express');
const bcrypt = require('bcryptjs');
const AccessKey = require('../models/AccessKey');

const router = express.Router();

// POST /api/auth/unlock  { key }
// Matches the presented key against every issued access key. On a match, the
// browser session is bound to that key's private namespace (ownerId), so the
// user only ever sees their own accounts. Keys are issued with
// `node src/scripts/add-key.js`; without a valid key the app does nothing.
router.post('/unlock', async (req, res) => {
  const { key } = req.body || {};
  if (!key) return res.status(400).json({ error: 'Key required.' });

  try {
    const keys = await AccessKey.find();
    if (keys.length === 0) {
      return res.status(500).json({
        error: 'No access keys issued yet. Run: node src/scripts/add-key.js "key" "label"',
      });
    }

    const match = keys.find((k) => bcrypt.compareSync(key, k.keyHash));
    if (!match) return res.status(401).json({ error: 'Wrong key.' });

    req.session.unlocked = true;
    req.session.ownerId = match._id;
    req.session.lastActivity = Date.now();

    match.lastUnlockAt = new Date();
    await match.save();

    res.json({ ok: true, label: match.label || null });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// GET /api/auth/status -> whether this browser session is unlocked.
router.get('/status', (req, res) => {
  res.json({ unlocked: !!(req.session && req.session.unlocked) });
});

// POST /api/auth/lock -> destroy the browser session (manual lock / logout).
router.post('/lock', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

module.exports = router;
