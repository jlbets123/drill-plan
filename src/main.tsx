import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { applyTheme, readPref } from './theme.ts'
import App from './App.tsx'
import { LangProvider } from './lang.tsx'

applyTheme(readPref()) // before first render, avoids a flash of the wrong theme

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LangProvider><App /></LangProvider>
  </StrictMode>,
)

// Offline support: the service worker is generated at build time (see vite.config.ts) and only registered in production builds.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  // A new version activates in the background (skipWaiting); when it takes over a page that already had one, offer a reload.
  const hadController = !!navigator.serviceWorker.controller
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) window.dispatchEvent(new Event('drillplan-update')) })
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL, updateViaCache: 'none' }).then((reg) => {
      // Check for a new deploy whenever the app comes back to the foreground.
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => undefined) })
    }).catch(() => { /* offline support is optional */ })
  })
}
