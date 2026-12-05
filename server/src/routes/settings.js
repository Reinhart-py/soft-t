const express = require('express');
const { getSettings, Settings } = require('../models/Settings');

const router = express.Router();

// GET /api/settings -> current app settings (inactivity timeout).
router.get('/', async (req, res) => {
  try {
    const s = await getSettings();
    res.json({ sessionTimeoutMinutes: s.sessionTimeoutMinutes });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// PUT /api/settings { sessionTimeoutMinutes }
router.put('/', async (req, res) => {
  const { sessionTimeoutMinutes } = req.body || {};
  const n = parseInt(sessionTimeoutMinutes, 10);
  if (!n || n < 1 || n > 10080) {
    return res.status(400).json({ error: 'sessionTimeoutMinutes must be 1..10080.' });
  }
  try {
    await getSettings(); // ensure the doc exists
    await Settings.findByIdAndUpdate('app', { sessionTimeoutMinutes: n });
    res.json({ sessionTimeoutMinutes: n });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
