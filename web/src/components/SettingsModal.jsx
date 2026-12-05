import React, { useEffect, useState } from 'react';
import { api } from '../lib/api';
import Modal from './Modal.jsx';

// Inactivity expiry for the browser session (not the Telegram logins — those
// stay in the database). After this many minutes idle, the app locks and the
// key is needed again.
export default function SettingsModal({ onClose, onLocked }) {
  const [minutes, setMinutes] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getSettings()
      .then((s) => {
        setMinutes(String(s.sessionTimeoutMinutes));
        setLoaded(true);
      })
      .catch((err) => (err.status === 401 ? onLocked() : setError(err.message)));
  }, [onLocked]);

  async function save(e) {
    e.preventDefault();
    const n = parseInt(minutes, 10);
    if (!n || n < 1) {
      setError('Enter a number of minutes (1 or more).');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await api.setSettings(n);
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
    } catch (err) {
      if (err.status === 401) return onLocked();
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Settings" onClose={onClose}>
      <form onSubmit={save}>
        <label htmlFor="to">Lock after inactivity (minutes)</label>
        <input
          id="to"
          inputMode="numeric"
          value={minutes}
          disabled={!loaded}
          onChange={(e) => setMinutes(e.target.value.replace(/[^0-9]/g, ''))}
          placeholder="30"
        />
        <p className="muted" style={{ fontSize: 12, marginTop: 10 }}>
          Applies to this browser session only. Your saved accounts stay logged in.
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
