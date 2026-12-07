import React from 'react';
import Avatar from './Avatar.jsx';

function timeLabel(ms) {
  if (!ms) return '';
  const d = new Date(ms);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  return sameDay
    ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export default function DialogList({ dialogs, loading, activeId, onSelect, query, onQuery }) {
  const filtered = query
    ? dialogs.filter((d) => d.name.toLowerCase().includes(query.toLowerCase()))
    : dialogs;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
      <div style={{ padding: 10, borderBottom: '1px solid var(--line)' }}>
        <input
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder="Search chats"
          style={{ fontSize: 13, padding: '7px 10px' }}
        />
      </div>

      <div style={{ overflowY: 'auto', flex: 1, minHeight: 0 }}>
        {loading && <div className="faint" style={{ padding: 16, fontSize: 13 }}>Loading chats…</div>}
        {!loading && filtered.length === 0 && (
          <div className="faint" style={{ padding: 16, fontSize: 13 }}>No chats.</div>
        )}
        {filtered.map((d) => {
          const active = d.id === activeId;
          return (
            <button
              key={d.id}
              onClick={() => onSelect(d)}
              style={{
                width: '100%',
                textAlign: 'left',
                border: 'none',
                borderRadius: 0,
                borderBottom: '1px solid var(--line)',
                background: active ? 'var(--paper-2)' : 'transparent',
                padding: '10px 12px',
                display: 'flex',
                gap: 10,
                alignItems: 'center',
              }}
            >
              <Avatar name={d.name} size={38} />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span
                    style={{
                      fontWeight: 600,
                      fontSize: 13.5,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {d.name}
                  </span>
                  <span className="faint" style={{ fontSize: 11, flex: '0 0 auto' }}>
                    {timeLabel(d.lastDate)}
                  </span>
                </div>
                <div
                  className="muted"
                  style={{
                    fontSize: 12.5,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {d.lastMessage || 'No messages yet'}
                </div>
              </div>
              {d.unreadCount > 0 && (
                <span
                  className="mono"
                  style={{
                    flex: '0 0 auto',
                    fontSize: 11,
                    minWidth: 18,
                    height: 18,
                    padding: '0 5px',
                    borderRadius: 9,
                    background: 'var(--invert-bg)',
                    color: 'var(--invert-ink)',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  {d.unreadCount}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
