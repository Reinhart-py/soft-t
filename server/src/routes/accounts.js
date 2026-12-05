const express = require('express');
const tg = require('../telegram/manager');

const router = express.Router();

function hasTelegramConfig() {
  return !!(process.env.TELEGRAM_API_ID && process.env.TELEGRAM_API_HASH);
}

// GET /api/accounts -> the caller's own logged-in accounts (scoped by key).
router.get('/', async (req, res) => {
  try {
    const accounts = await tg.listAccounts(req.session.ownerId);
    res.json({ accounts });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// POST /api/accounts/login/start { phone }
router.post('/login/start', async (req, res) => {
  if (!hasTelegramConfig()) {
    return res.status(500).json({ error: 'TELEGRAM_API_ID / TELEGRAM_API_HASH not set in .env' });
  }
  const { phone } = req.body || {};
  if (!phone) return res.status(400).json({ error: 'Phone number required.' });
  try {
    const out = await tg.startLogin(req.session.ownerId, phone.trim());
    res.json(out);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// POST /api/accounts/login/code { phone, code }
router.post('/login/code', async (req, res) => {
  const { phone, code } = req.body || {};
  if (!phone || !code) return res.status(400).json({ error: 'Phone and code required.' });
  try {
    const out = await tg.submitCode(req.session.ownerId, phone.trim(), code.trim());
    res.json(out);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// POST /api/accounts/login/password { phone, password }
router.post('/login/password', async (req, res) => {
  const { phone, password } = req.body || {};
  if (!phone || !password) return res.status(400).json({ error: 'Phone and password required.' });
  try {
    const out = await tg.submitPassword(req.session.ownerId, phone.trim(), password);
    res.json(out);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// POST /api/accounts/login/cancel { phone }
router.post('/login/cancel', async (req, res) => {
  const { phone } = req.body || {};
  if (phone) await tg.cancelLogin(req.session.ownerId, phone.trim());
  res.json({ ok: true });
});

// DELETE /api/accounts/:phone -> log out + remove one of the caller's accounts.
router.delete('/:phone', async (req, res) => {
  try {
    await tg.removeAccount(req.session.ownerId, req.params.phone);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
