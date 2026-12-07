const express = require('express');
const tg = require('../telegram/manager');

const router = express.Router();

// GET /api/chats/:phone/dialogs -> chat list for one of the caller's accounts.
router.get('/:phone/dialogs', async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 200, 500);
    const dialogs = await tg.getDialogs(req.session.ownerId, req.params.phone, limit);
    res.json({ dialogs });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// GET /api/chats/:phone/folders -> the account's own Telegram chat folders.
router.get('/:phone/folders', async (req, res) => {
  try {
    const folders = await tg.getFolders(req.session.ownerId, req.params.phone);
    res.json({ folders });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// GET /api/chats/:phone/messages/:chatId -> messages in one chat.
router.get('/:phone/messages/:chatId', async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 50, 200);
    const messages = await tg.getMessages(
      req.session.ownerId,
      req.params.phone,
      req.params.chatId,
      limit
    );
    res.json({ messages });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// POST /api/chats/:phone/send { chatId, text }
router.post('/:phone/send', async (req, res) => {
  const { chatId, text } = req.body || {};
  if (!chatId || !text) return res.status(400).json({ error: 'chatId and text required.' });
  try {
    const message = await tg.sendMessage(req.session.ownerId, req.params.phone, chatId, text);
    res.json({ message });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
