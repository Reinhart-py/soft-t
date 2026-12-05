import React, { useEffect, useState, useCallback } from 'react';
import { api } from './lib/api';
import Unlock from './components/Unlock.jsx';
import Shell from './components/Shell.jsx';

export default function App() {
  const [checking, setChecking] = useState(true);
  const [unlocked, setUnlocked] = useState(false);
  const [theme, setTheme] = useState(
    () => document.documentElement.getAttribute('data-theme') || 'light'
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('mika.theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(
    () => setTheme((t) => (t === 'light' ? 'dark' : 'light')),
    []
  );

  useEffect(() => {
    api
      .status()
      .then((s) => setUnlocked(!!s.unlocked))
      .catch(() => setUnlocked(false))
      .finally(() => setChecking(false));
  }, []);

  // Called by any screen when a request comes back 401 (locked/expired).
  const onLocked = useCallback(() => setUnlocked(false), []);

  if (checking) {
    return (
      <div style={{ height: '100%', display: 'grid', placeItems: 'center' }}>
        <span className="faint mono">Soft-T</span>
      </div>
    );
  }

  if (!unlocked) {
    return <Unlock theme={theme} onToggleTheme={toggleTheme} onUnlocked={() => setUnlocked(true)} />;
  }

  return <Shell theme={theme} onToggleTheme={toggleTheme} onLocked={onLocked} />;
}
