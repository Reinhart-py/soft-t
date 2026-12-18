const { TelegramClient, Api } = require('telegram');
const { StringSession } = require('telegram/sessions');
const { NewMessage } = require('telegram/events');
const { getPeerId } = require('telegram/Utils');
const Account = require('../models/Account');
const AccessKey = require('../models/AccessKey');

// Telegram API credentials (App ID + App hash from my.telegram.org). These
// identify the app to Telegram; they are not an account password. Resolve them
// per owner from their own Settings first, then fall back to the TELEGRAM_API_*
// environment variables. Nothing has to be set in a file for the app to run —
// each person can just add their own in Settings.
async function resolveApiCreds(owner) {
  if (owner) {
    const key = await AccessKey.findById(owner);
    if (key && key.apiId && key.apiHash) {
      return { apiId: key.apiId, apiHash: key.apiHash };
    }
  }
  const envId = parseInt(process.env.TELEGRAM_API_ID, 10);
  if (envId && process.env.TELEGRAM_API_HASH) {
    return { apiId: envId, apiHash: process.env.TELEGRAM_API_HASH };
  }
  const err = new Error(
    'Telegram API credentials are not set. Open Settings and add your App ID and App hash from my.telegram.org.'
  );
  err.code = 'no_api_creds';
  throw err;
}

// All maps are keyed by `${owner}:${phone}` so one user's accounts never
// collide with another's.
const liveClients = new Map();
const pendingLogins = new Map();

const kkey = (owner, phone) => `${owner}:${phone}`;

function makeClient(sessionStr, creds) {
  const client = new TelegramClient(new StringSession(sessionStr || ''), creds.apiId, creds.apiHash, {
    deviceModel: 'Soft-T Web',
    appVersion: '1.0.0',
    systemVersion: 'web',
    connectionRetries: 5,
    useWSS: false,
  });
  client.setLogLevel('none');
  return client;
}

// --- Login flow ---------------------------------------------------------
// GramJS's client.start() drives the flow via callbacks. We bridge those to
// HTTP by parking promises the route handlers resolve. The user logging in is
// the account's owner, entering their own code and 2FA password.

async function startLogin(owner, phone) {
  const k = kkey(owner, phone);
  if (pendingLogins.has(k)) {
    await cancelLogin(owner, phone);
  }

  const creds = await resolveApiCreds(owner);
  const client = makeClient('', creds);
  await client.connect();

  const pending = {
    client,
    codeResolver: null,
    passwordResolver: null,
    needsPassword: false,
    error: null,
    done: false,
    result: null,
  };
  pendingLogins.set(k, pending);

  pending.startPromise = client
    .start({
      phoneNumber: async () => phone,
      phoneCode: async () =>
        new Promise((resolve) => {
          pending.codeResolver = resolve;
        }),
      password: async () => {
        pending.needsPassword = true;
        return new Promise((resolve) => {
          pending.passwordResolver = resolve;
        });
      },
      onError: (err) => {
        pending.error = err;
      },
    })
    .then(async () => {
      const me = await client.getMe();
      const session = client.session.save();
      await Account.findOneAndUpdate(
        { owner, phone },
        {
          owner,
          phone,
          session,
          userId: me.id ? me.id.toString() : undefined,
          username: me.username || null,
          firstName: me.firstName || null,
          lastName: me.lastName || null,
          lastSeenAt: new Date(),
        },
        { upsert: true, new: true }
      );
      pending.done = true;
      pending.result = { phone, username: me.username, userId: me.id?.toString() };
      liveClients.set(k, client);
      pendingLogins.delete(k);
    })
    .catch((err) => {
      pending.error = err;
      pending.done = true;
    });

  return { status: 'code_sent' };
}

async function submitCode(owner, phone, code) {
  const pending = pendingLogins.get(kkey(owner, phone));
  if (!pending) throw new Error('No login in progress for this number.');
  if (!pending.codeResolver) await new Promise((r) => setTimeout(r, 300));
  if (!pending.codeResolver) throw new Error('Not ready for a code yet. Try again.');
  pending.codeResolver(code);
  pending.codeResolver = null;

  await new Promise((r) => setTimeout(r, 1500));

  if (pending.error && !pending.needsPassword) {
    throw new Error(pending.error.message || String(pending.error));
  }
  if (pending.done && pending.result) return { status: 'done', account: pending.result };
  if (pending.needsPassword) return { status: 'password_needed' };
  return { status: 'pending' };
}

async function submitPassword(owner, phone, password) {
  const pending = pendingLogins.get(kkey(owner, phone));
  if (!pending) throw new Error('No login in progress for this number.');
  if (!pending.passwordResolver) await new Promise((r) => setTimeout(r, 300));
  if (!pending.passwordResolver) throw new Error('Not ready for a password yet.');
  pending.passwordResolver(password);
  pending.passwordResolver = null;

  await new Promise((r) => setTimeout(r, 1500));

  if (pending.error) throw new Error(pending.error.message || String(pending.error));
  if (pending.done && pending.result) return { status: 'done', account: pending.result };
  return { status: 'pending' };
}

async function cancelLogin(owner, phone) {
  const k = kkey(owner, phone);
  const pending = pendingLogins.get(k);
  if (!pending) return;
  try {
    await pending.client.disconnect();
  } catch (e) {}
  pendingLogins.delete(k);
}

// --- Live clients for stored accounts -----------------------------------

async function getClient(owner, phone) {
  const k = kkey(owner, phone);
  if (liveClients.has(k)) return liveClients.get(k);

  const account = await Account.findOne({ owner, phone });
  if (!account) throw new Error('Account not found.');

  const creds = await resolveApiCreds(owner);
  const client = makeClient(account.session, creds);
  await client.connect();
  liveClients.set(k, client);
  return client;
}

async function listAccounts(owner) {
  const accounts = await Account.find({ owner }).sort({ createdAt: 1 });
  return accounts.map((a) => ({
    phone: a.phone,
    username: a.username,
    firstName: a.firstName,
    lastName: a.lastName,
    userId: a.userId,
    avatarDataUrl: a.avatarDataUrl || null,
    lastSeenAt: a.lastSeenAt,
  }));
}

async function removeAccount(owner, phone) {
  try {
    const client = await getClient(owner, phone);
    await client.invoke(new Api.auth.LogOut());
  } catch (e) {
    // If Telegram is unreachable, still drop it locally.
  }
  const k = kkey(owner, phone);
  if (liveClients.has(k)) {
    try {
      await liveClients.get(k).disconnect();
    } catch (e) {}
    liveClients.delete(k);
  }
  await Account.deleteOne({ owner, phone });
}

// Work out what kind of chat this is straight from the Telegram entity type,
// which is reliable, instead of GramJS's convenience flags (which are only set
// when the entity resolved). A broadcast channel is a "channel"; a basic group
// or a supergroup is a "group"; everything else (people and bots) is a user.
function classify(entity) {
  const cn = entity && entity.className;
  const isChannelEntity = cn === 'Channel' || cn === 'ChannelForbidden';
  const isBroadcast = isChannelEntity && !!entity.broadcast;
  const isMegagroup = isChannelEntity && !!entity.megagroup;
  const isBasicGroup = cn === 'Chat' || cn === 'ChatForbidden';
  return {
    isUser: cn === 'User',
    isGroup: isBasicGroup || isMegagroup,
    isChannel: isBroadcast,
    isBot: cn === 'User' && !!entity.bot,
  };
}

async function getDialogs(owner, phone, limit = 200) {
  const client = await getClient(owner, phone);
  const dialogs = await client.getDialogs({ limit });
  const mapped = dialogs.map((d) => {
    const entity = d.entity || {};
    const kind = classify(entity);
    let name = d.title || '';
    if (!name) {
      name =
        [entity.firstName, entity.lastName].filter(Boolean).join(' ') ||
        entity.username ||
        'Unknown';
    }
    return {
      id: d.id ? d.id.toString() : null,
      name,
      username: entity.username || null,
      ...kind,
      unreadCount: d.unreadCount || 0,
      lastMessage: d.message?.message || '',
      lastDate: d.message?.date ? d.message.date * 1000 : null,
    };
  });
  return mapped;
}

async function getMessages(owner, phone, chatId, limit = 50) {
  const client = await getClient(owner, phone);
  const messages = await client.getMessages(chatId, { limit });
  const me = await client.getMe();
  const myId = me.id ? me.id.toString() : null;
  return messages
    .map((m) => ({
      id: m.id,
      text: m.message || '',
      date: m.date ? m.date * 1000 : null,
      out: !!m.out,
      senderId: m.senderId ? m.senderId.toString() : null,
      mine: m.senderId ? m.senderId.toString() === myId : !!m.out,
    }))
    .reverse();
}

async function sendMessage(owner, phone, chatId, text) {
  const client = await getClient(owner, phone);
  const sent = await client.sendMessage(chatId, { message: text });
  return {
    id: sent.id,
    text: sent.message || text,
    date: sent.date ? sent.date * 1000 : Date.now(),
    out: true,
    mine: true,
  };
}

// Push new incoming messages for one of the user's own accounts to their own
// browser (via socket.io). Messages go only to the signed-in owner's screen.
async function subscribe(owner, phone, onMessage) {
  const client = await getClient(owner, phone);
  const handler = async (event) => {
    const msg = event.message;
    if (!msg) return;
    onMessage({
      phone,
      chatId: msg.chatId ? msg.chatId.toString() : null,
      id: msg.id,
      text: msg.message || '',
      date: msg.date ? msg.date * 1000 : Date.now(),
      out: !!msg.out,
      senderId: msg.senderId ? msg.senderId.toString() : null,
    });
  };
  client.addEventHandler(handler, new NewMessage({}));
  return () => client.removeEventHandler(handler, new NewMessage({}));
}

async function shutdown() {
  for (const [, client] of liveClients) {
    try {
      await client.disconnect();
    } catch (e) {}
  }
  liveClients.clear();
}

// Fetch the account's own Telegram chat folders (dialog filters). Telegram does
// not filter custom folders server-side, so we return each folder's peer ids and
// category flags and let the client decide which chats belong. The built-in
// "All chats" default is skipped; the app shows that as the "All" tab.
async function getFolders(owner, phone) {
  const client = await getClient(owner, phone);
  let res;
  try {
    res = await client.invoke(new Api.messages.GetDialogFilters());
  } catch (e) {
    return [];
  }
  const filters = Array.isArray(res) ? res : (res && res.filters) || [];
  const idOf = (peer) => {
    try {
      return getPeerId(peer).toString();
    } catch (e) {
      return null;
    }
  };
  const out = [];
  for (const f of filters) {
    if (f.className === 'DialogFilterDefault') continue;
    const title = f.title && typeof f.title === 'object' ? f.title.text || '' : f.title || '';
    out.push({
      id: f.id,
      title: title || 'Folder',
      emoticon: f.emoticon || '',
      pinnedIds: (f.pinnedPeers || []).map(idOf).filter(Boolean),
      includeIds: (f.includePeers || []).map(idOf).filter(Boolean),
      excludeIds: (f.excludePeers || []).map(idOf).filter(Boolean),
      flags: {
        contacts: !!f.contacts,
        nonContacts: !!f.nonContacts,
        groups: !!f.groups,
        broadcasts: !!f.broadcasts,
        bots: !!f.bots,
      },
    });
  }
  return out;
}

module.exports = {
  startLogin,
  submitCode,
  submitPassword,
  cancelLogin,
  listAccounts,
  removeAccount,
  getDialogs,
  getFolders,
  getMessages,
  sendMessage,
  subscribe,
  getClient,
  shutdown,
};
