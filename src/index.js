import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';

// Suppress React DevTools shimming warning
const originalWarn = console.warn;
globalThis.console = {
  ...console,
  warn: (...args) => {
    const message = args[0]?.toString?.() || '';
    if (!message.includes('__REACT_DEVTOOLS_GLOBAL_HOOK__')) {
      originalWarn(...args);
    }
  },
};

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
