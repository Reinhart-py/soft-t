import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles/theme.css';

// Restore saved theme before first paint is handled in index.html's data-theme;
// here we just sync from localStorage if present.
const saved = localStorage.getItem('mika.theme');
if (saved) document.documentElement.setAttribute('data-theme', saved);

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
