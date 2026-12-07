const express = require('express');
const { getSettings, Settings } = require('../models/Settings');
const AccessKey = require('../models/AccessKey');

const router = express.Router();

function ownerView(s, key) {
  const ownCreds = !!(key && key.apiId && key.apiHash);
  const envCreds = !!(parseInt(process.env.TELEGRAM_API_ID, 10) && process.env.TELEGRAM_API_HASH);
  return {
    sessionTimeoutMinutes: s.sessionTimeoutMinutes || 0,
    showGroups: !!(key && key.showGroups),
    showChannels: !!(key && key.showChannels),
    telegram: {
      configured: ownCreds || envCreds,
      source: ownCreds ? 'own' : envCreds ? 'server' : 'none',
      apiId: key && key.apiId ? key.apiId : null,
    },
  };
}

// GET /api/settings -> current settings for this signed-in owner.
router.get('/', async (req, res) => {
  try {
    const s = await getSettings();
    const key = await AccessKey.findById(req.session.ownerId);
    res.json(ownerView(s, key));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// PUT /api/settings { sessionTimeoutMinutes?, apiId?, apiHash?, showGroups?, showChannels? }
// Any subset. Timeout is global; everything else is stored on this owner's key.
router.put('/', async (req, res) => {
  const { sessionTimeoutMinutes, apiId, apiHash, showGroups, showChannels } = req.body || {};
  try {
    if (sessionTimeoutMinutes !== undefined) {
      const n = parseInt(sessionTimeoutMinutes, 10);
      if (Number.isNaN(n) || n < 0 || n > 10080) {
        return res.status(400).json({ error: 'Lock time must be 0 (never) to 10080 minutes.' });
      }
      await getSettings(); // ensure the doc exists
      await Settings.findByIdAndUpdate('app', { sessionTimeoutMinutes: n });
    }

    const keySet = {};
    if (apiId !== undefined || apiHash !== undefined) {
      const id = parseInt(apiId, 10);
      if (!id || !apiHash || String(apiHash).trim().length < 8) {
        return res.status(400).json({ error: 'Enter a valid Telegram App ID and App hash.' });
      }
      keySet.apiId = id;
      keySet.apiHash = String(apiHash).trim();
    }
    if (showGroups !== undefined) keySet.showGroups = !!showGroups;
    if (showChannels !== undefined) keySet.showChannels = !!showChannels;

    if (Object.keys(keySet).length) {
      await AccessKey.updateOne({ _id: req.session.ownerId }, { $set: keySet }, { upsert: true });
    }

    const s = await getSettings();
    const key = await AccessKey.findById(req.session.ownerId);
    res.json(ownerView(s, key));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
