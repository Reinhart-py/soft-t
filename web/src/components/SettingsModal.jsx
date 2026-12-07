import React, { useEffect, useState } from 'react';
import { api } from '../lib/api';
import Modal from './Modal.jsx';

// Two things live here, both optional and both saved in the database:
//  - Telegram API credentials (App ID + App hash from my.telegram.org). Needed
//    once to connect accounts; stored per person. If the server already has
//    them set, this section just shows "ready".
//  - Inactivity auto-lock. Blank or 0 = never lock (the default). The Telegram
//    logins themselves always stay saved; this only re-locks the browser.
export default function SettingsModal({ onClose, onLocked }) {
  const [minutes, setMinutes] = useState('');
  const [apiId, setApiId] = useState('');
  const [apiHash, setApiHash] = useState('');
  const [showGroups, setShowGroups] = useState(false);
  const [showChannels, setShowChannels] = useState(false);
  const [tg, setTg] = useState({ configured: false, source: 'none' });
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getSettings()
      .then((s) => {
        setMinutes(s.sessionTimeoutMinutes ? String(s.sessionTimeoutMinutes) : '');
        setTg(s.telegram || { configured: false, source: 'none' });
        if (s.telegram && s.telegram.apiId) setApiId(String(s.telegram.apiId));
        setShowGroups(!!s.showGroups);
        setShowChannels(!!s.showChannels);
        setLoaded(true);
      })
      .catch((err) => (err.status === 401 ? onLocked() : setError(err.message)));
  }, [onLocked]);

  async function save(e) {
    e.preventDefault();
    setError('');

    const patch = {};
    patch.sessionTimeoutMinutes = minutes.trim() === '' ? 0 : parseInt(minutes, 10) || 0;

    // Only send credentials if the user actually typed a new hash.
    if (apiHash.trim()) {
      if (!parseInt(apiId, 10)) {
        setError('Enter your Telegram App ID (a number).');
        return;
      }
      patch.apiId = parseInt(apiId, 10);
      patch.apiHash = apiHash.trim();
    }

    patch.showGroups = showGroups;
    patch.showChannels = showChannels;

    setBusy(true);
    try {
      const res = await api.setSettings(patch);
      if (res.telegram) setTg(res.telegram);
      setApiHash('');
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
    } catch (err) {
      if (err.status === 401) return onLocked();
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  // Groups and channels toggles save as soon as they change, so the chat list
  // updates the moment you close Settings. Private messages are always on.
  async function toggleVisibility(field, value) {
    if (field === 'showGroups') setShowGroups(value);
    else setShowChannels(value);
    try {
      await api.setSettings({ [field]: value });
    } catch (err) {
      if (err.status === 401) return onLocked();
      setError(err.message);
    }
  }

  return (
    <Modal title="Settings" onClose={onClose}>
      <form onSubmit={save}>
        <label>Telegram API</label>
        <p className="muted" style={{ fontSize: 12, margin: '2px 0 10px' }}>
          {tg.configured
            ? tg.source === 'server'
              ? 'Ready. The server provides credentials. You can override them below.'
              : 'Ready. Your credentials are saved.'
            : 'Add your App ID and App hash from my.telegram.org → API development tools. Needed once to connect accounts.'}
        </p>
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            style={{ flex: '0 0 40%' }}
            inputMode="numeric"
            value={apiId}
            disabled={!loaded}
            onChange={(e) => setApiId(e.target.value.replace(/[^0-9]/g, ''))}
            placeholder="App ID"
          />
          <input
            style={{ flex: 1 }}
            value={apiHash}
            disabled={!loaded}
            onChange={(e) => setApiHash(e.target.value)}
            placeholder={tg.configured ? 'App hash (leave blank to keep)' : 'App hash'}
          />
        </div>

        <label style={{ marginTop: 18, display: 'block' }}>Chats to show</label>
        <p className="muted" style={{ fontSize: 12, margin: '2px 0 10px' }}>
          Private messages are always shown. Turn these on to also see groups and
          channels in your chat list.
        </p>
        <label className="toggle-row">
          <input
            type="checkbox"
            checked={showGroups}
            disabled={!loaded}
            onChange={(e) => toggleVisibility('showGroups', e.target.checked)}
          />
          <span>Show groups</span>
        </label>
        <label className="toggle-row">
          <input
            type="checkbox"
            checked={showChannels}
            disabled={!loaded}
            onChange={(e) => toggleVisibility('showChannels', e.target.checked)}
          />
          <span>Show channels</span>
        </label>

        <label htmlFor="to" style={{ marginTop: 18, display: 'block' }}>
          Lock after inactivity (minutes)
        </label>
        <input
          id="to"
          inputMode="numeric"
          value={minutes}
          disabled={!loaded}
          onChange={(e) => setMinutes(e.target.value.replace(/[^0-9]/g, ''))}
          placeholder="Never"
        />
        <p className="muted" style={{ fontSize: 12, marginTop: 10 }}>
          Leave blank to never auto-lock. Your saved accounts stay logged in either way.
        </p>

        {error && (
          <div style={{ fontSize: 13, marginTop: 12 }}>
            <span style={{ borderBottom: '2px solid var(--ink)' }}>{error}</span>
          </div>
        )}

        <div style={{ display: 'flex', gap: 8, marginTop: 18, justifyContent: 'flex-end', alignItems: 'center' }}>
          {saved && <span className="muted" style={{ fontSize: 12 }}>Saved</span>}
          <button type="button" className="ghost" onClick={onClose}>
            Close
          </button>
          <button type="submit" className="primary" disabled={busy || !loaded}>
            {busy ? 'Saving…' : 'Save'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
