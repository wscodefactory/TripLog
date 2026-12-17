import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './style/global.css'
import './style/interface.css'
import App from './App.tsx'
import { LanguageProvider } from './i18n/LanguageProvider'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LanguageProvider>
      <App />
    </LanguageProvider>
  </StrictMode>,
)
