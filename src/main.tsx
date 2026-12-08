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
