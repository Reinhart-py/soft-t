const express = require('express');
const { getSettings, Settings } = require('../models/Settings');
const AccessKey = require('../models/AccessKey');

const router = express.Router();

// GET /api/settings -> current settings for this signed-in owner.
//   sessionTimeoutMinutes: 0 = never auto-lock.
//   telegram.configured: whether usable API creds exist (this owner's own, or
//                        the server env fallback). We never return the values.
router.get('/', async (req, res) => {
  try {
    const s = await getSettings();
    const key = await AccessKey.findById(req.session.ownerId);
    const ownCreds = !!(key && key.apiId && key.apiHash);
    const envCreds = !!(parseInt(process.env.TELEGRAM_API_ID, 10) && process.env.TELEGRAM_API_HASH);
    res.json({
      sessionTimeoutMinutes: s.sessionTimeoutMinutes || 0,
      telegram: {
        configured: ownCreds || envCreds,
        source: ownCreds ? 'own' : envCreds ? 'server' : 'none',
        apiId: key && key.apiId ? key.apiId : null,
      },
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// PUT /api/settings { sessionTimeoutMinutes?, apiId?, apiHash? }
// Any subset. Timeout is global; API creds are stored on this owner's key.
router.put('/', async (req, res) => {
  const { sessionTimeoutMinutes, apiId, apiHash } = req.body || {};
  try {
    if (sessionTimeoutMinutes !== undefined) {
      const n = parseInt(sessionTimeoutMinutes, 10);
      if (Number.isNaN(n) || n < 0 || n > 10080) {
        return res.status(400).json({ error: 'Lock time must be 0 (never) to 10080 minutes.' });
      }
      await getSettings(); // ensure the doc exists
      await Settings.findByIdAndUpdate('app', { sessionTimeoutMinutes: n });
    }

    if (apiId !== undefined || apiHash !== undefined) {
      const id = parseInt(apiId, 10);
      if (!id || !apiHash || String(apiHash).trim().length < 8) {
        return res.status(400).json({ error: 'Enter a valid Telegram App ID and App hash.' });
      }
      await AccessKey.updateOne(
        { _id: req.session.ownerId },
        { $set: { apiId: id, apiHash: String(apiHash).trim() } },
        { upsert: true }
      );
    }

    const s = await getSettings();
    const key = await AccessKey.findById(req.session.ownerId);
    res.json({
      sessionTimeoutMinutes: s.sessionTimeoutMinutes || 0,
      telegram: { configured: !!(key && key.apiId && key.apiHash) || !!(parseInt(process.env.TELEGRAM_API_ID, 10) && process.env.TELEGRAM_API_HASH) },
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
