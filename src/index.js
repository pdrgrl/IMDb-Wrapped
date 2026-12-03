import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource-variable/archivo/wdth.css';
import './fonts.css';
import './index.css';
import App from './App';

// Suppress React DevTools shimming warning
if (typeof window !== 'undefined') {
  const originalWarn = console.warn;
  console.warn = (...args) => {
    const message = args[0]?.toString?.() || '';
    if (!message.includes('__REACT_DEVTOOLS_GLOBAL_HOOK__')) {
      originalWarn(...args);
    }
  };
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
