import React from 'react';

// Monochrome initials chip. No colors — just inked paper.
export default function Avatar({ name, size = 34, active = false }) {
  const initials = (name || '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        display: 'grid',
        placeItems: 'center',
        flex: '0 0 auto',
        fontSize: size * 0.38,
        fontWeight: 600,
        background: active ? 'var(--invert-bg)' : 'var(--paper-2)',
        color: active ? 'var(--invert-ink)' : 'var(--ink-soft)',
        border: '1px solid var(--line)',
        userSelect: 'none',
      }}
    >
      {initials}
    </div>
  );
}
