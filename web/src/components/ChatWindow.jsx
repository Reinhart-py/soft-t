import React, { useEffect, useRef, useState } from 'react';
import Avatar from './Avatar.jsx';

function timeLabel(ms) {
  if (!ms) return '';
  return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function exportChat(chat, messages) {
  const lines = messages.map((m) => {
    const who = m.mine ? 'Me' : chat.name || 'Them';
    const when = m.date ? new Date(m.date).toLocaleString() : '';
    return `[${when}] ${who}: ${m.text || ''}`;
  });
  const header = `Chat with ${chat.name || 'unknown'}${chat.username ? ' (@' + chat.username + ')' : ''}\nExported ${new Date().toLocaleString()}\n\n`;
  const blob = new Blob([header + lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safe = (chat.name || 'chat').replace(/[^a-z0-9]+/gi, '-').toLowerCase();
  a.href = url;
  a.download = `soft-t-${safe}.txt`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function ChatWindow({ chat, messages, loading, onSend, sending }) {
  const [text, setText] = useState('');
  const scrollRef = useRef(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, chat && chat.id]);

  if (!chat) {
    return (
      <div style={{ height: '100%', display: 'grid', placeItems: 'center' }}>
        <span className="faint" style={{ fontSize: 13 }}>Select a chat</span>
      </div>
    );
  }

  function submit(e) {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    onSend(t);
    setText('');
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
      {/* chat header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '10px 14px',
          borderBottom: '1px solid var(--line)',
          background: 'var(--paper)',
        }}
      >
        <Avatar name={chat.name} size={32} />
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ fontWeight: 600, fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {chat.name}
          </div>
          {chat.username && (
            <div className="faint mono" style={{ fontSize: 11 }}>@{chat.username}</div>
          )}
        </div>
        <button
          className="ghost"
          type="button"
          onClick={() => exportChat(chat, messages)}
          disabled={loading || !messages.length}
          style={{ flex: '0 0 auto' }}
        >
          Export
        </button>
      </div>

      {/* messages */}
      <div ref={scrollRef} style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '14px 14px 6px' }}>
        {loading && <div className="faint" style={{ fontSize: 13 }}>Loading…</div>}
        {!loading &&
          messages.map((m) => (
            <div
              key={m.id}
              style={{
                display: 'flex',
                justifyContent: m.mine ? 'flex-end' : 'flex-start',
                marginBottom: 8,
              }}
            >
              <div
                style={{
                  maxWidth: '72%',
                  padding: '7px 11px',
                  borderRadius: 12,
                  fontSize: 13.5,
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  border: '1px solid',
                  background: m.mine ? 'var(--invert-bg)' : 'var(--paper)',
                  color: m.mine ? 'var(--invert-ink)' : 'var(--ink)',
                  borderColor: m.mine ? 'var(--invert-bg)' : 'var(--line)',
                }}
              >
                <div>{m.text || <span className="faint">[no text]</span>}</div>
                <div
                  style={{
                    fontSize: 10,
                    marginTop: 3,
                    textAlign: 'right',
                    opacity: 0.6,
                  }}
                  className="mono"
                >
                  {timeLabel(m.date)}
                </div>
              </div>
            </div>
          ))}
      </div>

      {/* composer */}
      <form
        onSubmit={submit}
        style={{
          display: 'flex',
          gap: 8,
          padding: 10,
          borderTop: '1px solid var(--line)',
          background: 'var(--paper)',
        }}
      >
        <textarea
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) submit(e);
          }}
          placeholder="Message"
          style={{ resize: 'none', padding: '9px 11px', lineHeight: 1.4 }}
        />
        <button className="primary" type="submit" disabled={sending || !text.trim()} style={{ flex: '0 0 auto' }}>
          {sending ? '…' : 'Send'}
        </button>
      </form>
    </div>
  );
}
