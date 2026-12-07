import React from 'react';

// The chat folders you made in Telegram, shown as tabs across the top. "All" is
// always first. Tapping a folder filters the chat list to that folder. If you
// have no folders, only "All" shows.
export default function FolderTabs({ folders, activeId, onSelect }) {
  return (
    <div className="folder-tabs" role="tablist">
      <button
        role="tab"
        className={'folder-tab' + (activeId == null ? ' is-active' : '')}
        aria-selected={activeId == null}
        onClick={() => onSelect(null)}
      >
        All
      </button>
      {folders.map((f) => (
        <button
          key={f.id}
          role="tab"
          className={'folder-tab' + (activeId === f.id ? ' is-active' : '')}
          aria-selected={activeId === f.id}
          onClick={() => onSelect(f.id)}
          title={f.title}
        >
          {f.emoticon ? f.emoticon + ' ' : ''}
          {f.title}
        </button>
      ))}
    </div>
  );
}
