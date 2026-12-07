import React, { useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { api } from '../lib/api';
import Avatar from './Avatar.jsx';
import DialogList from './DialogList.jsx';
import ChatWindow from './ChatWindow.jsx';
import AddAccountModal from './AddAccountModal.jsx';
import SettingsModal from './SettingsModal.jsx';
import AccountMenu from './AccountMenu.jsx';
import FolderTabs from './FolderTabs.jsx';

export default function Shell({ theme, onToggleTheme, onLocked }) {
  const [accounts, setAccounts] = useState([]);
  const [activePhone, setActivePhone] = useState(null);

  const [dialogs, setDialogs] = useState([]);
  const [dialogsLoading, setDialogsLoading] = useState(false);
  const [dialogQuery, setDialogQuery] = useState('');

  // Telegram chat folders for the active account, and which one is selected
  // (null = the "All" tab).
  const [folders, setFolders] = useState([]);
  const [activeFolderId, setActiveFolderId] = useState(null);

  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [sending, setSending] = useState(false);

  const [showAdd, setShowAdd] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showMenu, setShowMenu] = useState(false); // profile menu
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

  // Load dialogs and folders whenever the active account changes.
  useEffect(() => {
    if (!activePhone) {
      setDialogs([]);
      setFolders([]);
      return;
    }
    let cancelled = false;
    setDialogsLoading(true);
    setActiveChat(null);
    setMessages([]);
    setFolders([]);
    setActiveFolderId(null);
    api
      .dialogs(activePhone)
      .then(({ dialogs }) => !cancelled && setDialogs(dialogs))
      .catch((err) => !cancelled && guard(err))
      .finally(() => !cancelled && setDialogsLoading(false));
    // Folders are a nice-to-have; a failure here should not block the chat list.
    api
      .folders(activePhone)
      .then(({ folders }) => !cancelled && setFolders(folders || []))
      .catch(() => {});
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
  const activeName = activeAccount
    ? [activeAccount.firstName, activeAccount.lastName].filter(Boolean).join(' ') ||
      activeAccount.username ||
      activeAccount.phone
    : 'Profile';

  // Does a chat belong to the given Telegram folder? Membership is the folder's
  // pinned/included peers, plus its category flags (people, groups, channels,
  // bots), minus anything it explicitly excludes. Best-effort: Telegram's finer
  // folder rules (exclude muted/read/archived) are not applied here.
  function inFolder(d, folder) {
    if (!folder) return true;
    if (folder.excludeIds && folder.excludeIds.includes(d.id)) return false;
    if (
      (folder.pinnedIds && folder.pinnedIds.includes(d.id)) ||
      (folder.includeIds && folder.includeIds.includes(d.id))
    )
      return true;
    const fl = folder.flags || {};
    if (d.isBot) return !!fl.bots;
    if (d.isGroup) return !!fl.groups;
    if (d.isChannel) return !!fl.broadcasts;
    if (d.isUser) return !!(fl.contacts || fl.nonContacts);
    return false;
  }

  const activeFolder = activeFolderId == null ? null : folders.find((f) => f.id === activeFolderId);

  // The "All" tab keeps the global rule: private chats always show, groups and
  // channels only when turned on in Settings. A chosen folder shows exactly what
  // the user put in it, since they built that folder on purpose.
  const visibleDialogs = dialogs.filter((d) => {
    if (activeFolderId == null || !activeFolder) {
      return (
        (!d.isGroup && !d.isChannel) ||
        (d.isGroup && prefs.showGroups) ||
        (d.isChannel && prefs.showChannels)
      );
    }
    return inFolder(d, activeFolder);
  });

  return (
    <div className="shell">
      {/* top bar: profile (accounts live here) + chat folders */}
      <div className="topbar">
        <button
          className="ghost profile-btn"
          onClick={() => setShowMenu(true)}
          title={'Profile and accounts (' + activeName + ')'}
          aria-label="Profile and accounts"
        >
          <Avatar name={activeName} size={30} active />
        </button>
        <FolderTabs folders={folders} activeId={activeFolderId} onSelect={setActiveFolderId} />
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

      {showMenu && (
        <AccountMenu
          accounts={accounts}
          activePhone={activePhone}
          onSwitch={(phone) => {
            setActivePhone(phone);
            setView('list');
          }}
          onAdd={() => setShowAdd(true)}
          onSettings={() => setShowSettings(true)}
          onLock={lock}
          theme={theme}
          onToggleTheme={onToggleTheme}
          onClose={() => setShowMenu(false)}
        />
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
