import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import './styles/index.css';
import App from './App';
import { useApp } from './state/store';

// Test/automation hook (Playwright, screenshots). Exposes store actions only; no secrets live in this app.
(window as unknown as { __rei: unknown }).__rei = { getState: useApp.getState };

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Offline support: precache the app once loaded (no-op in dev).
if (import.meta.env.PROD) registerSW({ immediate: true });
