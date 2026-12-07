import React, { useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { api } from '../lib/api';
import Avatar from './Avatar.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import DialogList from './DialogList.jsx';
import ChatWindow from './ChatWindow.jsx';
import AddAccountModal from './AddAccountModal.jsx';
import SettingsModal from './SettingsModal.jsx';

export default function Shell({ theme, onToggleTheme, onLocked }) {
  const [accounts, setAccounts] = useState([]);
  const [activePhone, setActivePhone] = useState(null);

  const [dialogs, setDialogs] = useState([]);
  const [dialogsLoading, setDialogsLoading] = useState(false);
  const [dialogQuery, setDialogQuery] = useState('');

  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [sending, setSending] = useState(false);

  const [showAdd, setShowAdd] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [view, setView] = useState('list'); // mobile pane
  const [error, setError] = useState('');

  // Chat-list visibility. Private chats are always shown; groups and channels
  // stay hidden until turned on in Settings.
  const [prefs, setPrefs] = useState({ showGroups: false, showChannels: false });

  const socketRef = useRef(null);
  const activeChatRef = useRef(null);
  const activePhoneRef = useRef(null);
  activeChatRef.current = activeChat;
  activePhoneRef.current = activePhone;

  const guard = useCallback(
    (err) => {
      if (err && err.status === 401) {
        onLocked();
        return true;
      }
      setError((err && err.message) || 'Something went wrong.');
      return false;
    },
    [onLocked]
  );

  // Load accounts on mount.
  const loadAccounts = useCallback(async () => {
    try {
      const { accounts } = await api.accounts();
      setAccounts(accounts);
      setActivePhone((prev) => prev || (accounts[0] ? accounts[0].phone : null));
    } catch (err) {
      guard(err);
    }
  }, [guard]);

  const loadPrefs = useCallback(async () => {
    try {
      const s = await api.getSettings();
      setPrefs({ showGroups: !!s.showGroups, showChannels: !!s.showChannels });
    } catch (err) {
      guard(err);
    }
  }, [guard]);

  useEffect(() => {
    loadAccounts();
    loadPrefs();
  }, [loadAccounts, loadPrefs]);

  // Load dialogs whenever the active account changes.
  useEffect(() => {
    if (!activePhone) {
      setDialogs([]);
      return;
    }
    let cancelled = false;
    setDialogsLoading(true);
    setActiveChat(null);
    setMessages([]);
    api
      .dialogs(activePhone)
      .then(({ dialogs }) => !cancelled && setDialogs(dialogs))
      .catch((err) => !cancelled && guard(err))
      .finally(() => !cancelled && setDialogsLoading(false));
    return () => {
      cancelled = true;
    };
  }, [activePhone, guard]);

  // Live incoming messages via socket.io, scoped to the active account.
  useEffect(() => {
    const socket = io('/', { withCredentials: true });
    socketRef.current = socket;

    socket.on('message', (msg) => {
      if (msg.phone !== activePhoneRef.current) return;
      // If it belongs to the open chat, append it.
      const chat = activeChatRef.current;
      if (chat && msg.chatId === chat.id) {
        setMessages((prev) => [
          ...prev,
          {
            id: msg.id,
            text: msg.text,
            date: msg.date,
            out: msg.out,
            mine: msg.out,
          },
        ]);
      }
      // Refresh the dialog preview for the active account.
      api
        .dialogs(activePhoneRef.current)
        .then(({ dialogs }) => setDialogs(dialogs))
        .catch(() => {});
    });

    return () => socket.close();
  }, []);

  // (Re)watch the active account for live updates.
  useEffect(() => {
    const socket = socketRef.current;
    if (socket && activePhone) socket.emit('watch', activePhone);
  }, [activePhone]);

  async function openChat(d) {
    setActiveChat(d);
    setView('chat');
    setMessagesLoading(true);
    try {
      const { messages } = await api.messages(activePhone, d.id);
      setMessages(messages);
    } catch (err) {
      guard(err);
    } finally {
      setMessagesLoading(false);
    }
  }

  async function send(text) {
    if (!activeChat) return;
    setSending(true);
    try {
      const { message } = await api.send(activePhone, activeChat.id, text);
      setMessages((prev) => [...prev, message]);
    } catch (err) {
      guard(err);
    } finally {
      setSending(false);
    }
  }

  async function lock() {
    try {
      await api.lock();
    } catch (e) {}
    onLocked();
  }

  const activeAccount = accounts.find((a) => a.phone === activePhone);

  // Private chats always show. Groups/channels only when turned on in Settings.
  const visibleDialogs = dialogs.filter(
    (d) => (!d.isGroup && !d.isChannel) || (d.isGroup && prefs.showGroups) || (d.isChannel && prefs.showChannels)
  );

  return (
    <div className="shell">
      {/* top bar */}
      <div className="topbar">
        <span className="mono brand">Soft-T</span>

        {/* account switcher */}
        <div className="switcher">
          {accounts.map((a) => {
            const name = [a.firstName, a.lastName].filter(Boolean).join(' ') || a.username || a.phone;
            const active = a.phone === activePhone;
            return (
              <button
                key={a.phone}
                className="ghost"
                onClick={() => {
                  setActivePhone(a.phone);
                  setView('list');
                }}
                title={name + ' · ' + a.phone}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 7,
                  padding: '4px 8px 4px 4px',
                  flex: '0 0 auto',
                  border: active ? '1px solid var(--line-strong)' : '1px solid transparent',
                  background: active ? 'var(--bg)' : 'transparent',
                }}
              >
                <Avatar name={name} size={26} active={active} />
                <span
                  style={{
                    fontSize: 12.5,
                    fontWeight: active ? 600 : 400,
                    maxWidth: 110,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {name}
                </span>
              </button>
            );
          })}
          <button className="ghost mono" onClick={() => setShowAdd(true)} style={{ flex: '0 0 auto' }}>
            + add
          </button>
        </div>

        <div className="topbar-actions">
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          <button className="ghost mono" onClick={() => setShowSettings(true)}>
            settings
          </button>
          <button className="mono" onClick={lock}>
            lock
          </button>
        </div>
      </div>

      {error && (
        <div
          style={{
            padding: '6px 14px',
            fontSize: 12.5,
            borderBottom: '1px solid var(--line)',
            background: 'var(--paper-2)',
          }}
        >
          {error}{' '}
          <button className="ghost" style={{ padding: '0 6px', fontSize: 12 }} onClick={() => setError('')}>
            dismiss
          </button>
        </div>
      )}

      {/* body */}
      {accounts.length === 0 ? (
        <div style={{ flex: 1, display: 'grid', placeItems: 'center', padding: 24, textAlign: 'center' }}>
          <div>
            <div style={{ fontWeight: 600, marginBottom: 6 }}>No accounts yet</div>
            <div className="muted" style={{ fontSize: 13, marginBottom: 16 }}>
              Add one of your Telegram numbers to get started.
            </div>
            <button className="primary" onClick={() => setShowAdd(true)}>
              Add account
            </button>
          </div>
        </div>
      ) : (
        <div className="cols" data-view={view}>
          <div className="col-list">
            <DialogList
              dialogs={visibleDialogs}
              loading={dialogsLoading}
              activeId={activeChat && activeChat.id}
              onSelect={openChat}
              query={dialogQuery}
              onQuery={setDialogQuery}
            />
          </div>
          <div className="col-chat" style={{ display: 'flex', flexDirection: 'column' }}>
            {/* mobile-only back button; hidden (and zero-height) on desktop */}
            <button className="back-btn ghost mono" onClick={() => setView('list')} style={{ margin: 8 }}>
              ‹ chats
            </button>
            <div style={{ flex: 1, minHeight: 0 }}>
              <ChatWindow
                chat={activeChat}
                messages={messages}
                loading={messagesLoading}
                onSend={send}
                sending={sending}
              />
            </div>
          </div>
        </div>
      )}

      {showAdd && (
        <AddAccountModal
          onClose={() => setShowAdd(false)}
          onAdded={loadAccounts}
          onLocked={onLocked}
        />
      )}
      {showSettings && (
        <SettingsModal
          onClose={() => {
            setShowSettings(false);
            loadPrefs();
          }}
          onLocked={onLocked}
        />
      )}
    </div>
  );
}
