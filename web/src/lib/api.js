// Thin fetch wrapper. All requests send the session cookie (same origin via the
// Vite proxy in dev). A 401 means the browser session is locked or expired —
// callers watch for `locked`/`expired` and bounce back to the unlock screen.

async function req(method, path, body) {
  const res = await fetch('/api' + path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'include',
  });
  let data = null;
  try {
    data = await res.json();
  } catch (e) {}
  if (!res.ok) {
    const err = new Error((data && data.error) || res.statusText);
    err.status = res.status;
    err.code = data && data.error;
    throw err;
  }
  return data;
}

export const api = {
  // auth
  status: () => req('GET', '/auth/status'),
  unlock: (key) => req('POST', '/auth/unlock', { key }),
  lock: () => req('POST', '/auth/lock'),

  // accounts
  accounts: () => req('GET', '/accounts'),
  loginStart: (phone) => req('POST', '/accounts/login/start', { phone }),
  loginCode: (phone, code) => req('POST', '/accounts/login/code', { phone, code }),
  loginPassword: (phone, password) =>
    req('POST', '/accounts/login/password', { phone, password }),
  loginCancel: (phone) => req('POST', '/accounts/login/cancel', { phone }),
  removeAccount: (phone) => req('DELETE', '/accounts/' + encodeURIComponent(phone)),

  // chats
  dialogs: (phone) => req('GET', `/chats/${encodeURIComponent(phone)}/dialogs`),
  folders: (phone) => req('GET', `/chats/${encodeURIComponent(phone)}/folders`),
  messages: (phone, chatId) =>
    req('GET', `/chats/${encodeURIComponent(phone)}/messages/${encodeURIComponent(chatId)}`),
  send: (phone, chatId, text) =>
    req('POST', `/chats/${encodeURIComponent(phone)}/send`, { chatId, text }),

  // settings
  getSettings: () => req('GET', '/settings'),
  setSettings: (patch) => req('PUT', '/settings', patch),
};
