import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { tryReloadForChunkError } from './utils/chunkReload'
import { initAnalyticsFromStoredConsent } from './utils/analyticsConsent'

// Vite fires this when a lazy chunk's preload fails (typically a stale tab
// after a deploy). Reload once to pick up the new build; if that already
// happened recently, let the error reach the app error boundary instead.
window.addEventListener('vite:preloadError', (event) => {
  if (tryReloadForChunkError()) {
    event.preventDefault();
  }
});

// Google Analytics loads only if the visitor has previously accepted analytics.
initAnalyticsFromStoredConsent();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Register Progressive Web App Service Worker
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.error('Service worker registration failed:', err);
    });
  });
}
