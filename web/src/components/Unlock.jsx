import React, { useState } from 'react';
import { api } from '../lib/api';
import ThemeToggle from './ThemeToggle.jsx';

// The key gate. Enter the access key you were given; it unlocks your own
// private space. Nothing in the app works until this succeeds.
export default function Unlock({ theme, onToggleTheme, onUnlocked }) {
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    if (!key.trim()) return;
    setBusy(true);
    setError('');
    try {
      await api.unlock(key.trim());
      onUnlocked();
    } catch (err) {
      setError(err.message || 'Could not unlock.');
      setBusy(false);
    }
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '14px 18px',
        }}
      >
        <span className="mono" style={{ fontWeight: 600, letterSpacing: 1 }}>
          Soft-T
        </span>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>

      <div style={{ flex: 1, display: 'grid', placeItems: 'center', padding: 20 }}>
        <form
          onSubmit={submit}
          style={{
            width: '100%',
            maxWidth: 340,
            background: 'var(--paper)',
            border: '1px solid var(--line)',
            borderRadius: 'var(--radius)',
            padding: 24,
            boxShadow: 'var(--shadow)',
          }}
        >
          <div style={{ marginBottom: 18 }}>
            <div style={{ fontWeight: 600, fontSize: 16, marginBottom: 4 }}>Enter license</div>
            <div className="muted" style={{ fontSize: 13 }}>
              Your license opens your own accounts.
            </div>
          </div>

          <label htmlFor="key">License key</label>
          <input
            id="key"
            type="password"
            autoFocus
            autoComplete="off"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder="••••••••••••"
          />

          {error && (
            <div style={{ color: 'var(--ink)', fontSize: 13, marginTop: 12 }}>
              <span style={{ borderBottom: '2px solid var(--ink)' }}>{error}</span>
            </div>
          )}

          <button
            className="primary"
            type="submit"
            disabled={busy || !key.trim()}
            style={{ width: '100%', marginTop: 18 }}
          >
            {busy ? 'Unlocking…' : 'Unlock'}
          </button>
        </form>
      </div>
    </div>
  );
}
