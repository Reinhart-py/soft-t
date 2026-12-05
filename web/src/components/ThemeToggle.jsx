import React from 'react';

// Monochrome text toggle — no colored icon. Shows the mode you'll switch TO.
export default function ThemeToggle({ theme, onToggle }) {
  return (
    <button className="ghost mono" onClick={onToggle} title="Toggle light / dark" style={{ minWidth: 60 }}>
      {theme === 'light' ? 'dark' : 'light'}
    </button>
  );
}
