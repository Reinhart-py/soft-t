import React from 'react';
import Modal from './Modal.jsx';
import Avatar from './Avatar.jsx';

// The profile menu. Everything about "who am I and the app" lives here:
// switching between your logged-in Telegram accounts, adding another, settings,
// theme, and locking. The top bar is left for chat folders, not accounts.
function accountName(a) {
  return [a.firstName, a.lastName].filter(Boolean).join(' ') || a.username || a.phone;
}

export default function AccountMenu({
  accounts,
  activePhone,
  onSwitch,
  onAdd,
  onSettings,
  onLock,
  theme,
  onToggleTheme,
  onClose,
}) {
  return (
    <Modal title="Profile" onClose={onClose}>
      <div className="muted" style={{ fontSize: 12, marginBottom: 8 }}>
        Your accounts
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 12 }}>
        {accounts.map((a) => {
          const name = accountName(a);
          const active = a.phone === activePhone;
          return (
            <button
              key={a.phone}
              className="ghost account-row"
              onClick={() => {
                if (!active) onSwitch(a.phone);
                onClose();
              }}
              aria-current={active}
            >
              <Avatar name={name} size={34} active={active} />
              <span style={{ minWidth: 0, flex: 1, textAlign: 'left' }}>
                <span className="account-row-name">{name}</span>
                <span className="faint mono account-row-phone">{a.phone}</span>
              </span>
              {active && <span className="mono faint" style={{ fontSize: 11 }}>active</span>}
            </button>
          );
        })}
      </div>

      <button className="ghost mono" style={{ width: '100%' }} onClick={() => { onClose(); onAdd(); }}>
        + Add account
      </button>

      <div style={{ height: 1, background: 'var(--line)', margin: '14px 0' }} />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <button className="ghost" style={{ width: '100%', textAlign: 'left' }} onClick={() => { onClose(); onSettings(); }}>
          Settings
        </button>
        <button className="ghost" style={{ width: '100%', textAlign: 'left' }} onClick={onToggleTheme}>
          Theme: {theme === 'dark' ? 'Dark' : 'Light'} (tap to switch)
        </button>
        <button className="ghost" style={{ width: '100%', textAlign: 'left' }} onClick={() => { onClose(); onLock(); }}>
          Lock
        </button>
      </div>
    </Modal>
  );
}
