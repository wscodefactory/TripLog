import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './style/global.css'
import './style/interface.css'
import { recovery } from './features/auth/useAdminSession'
import { ResetPassword } from './features/auth/PasswordRecovery'
import App from './App.tsx'
import { LanguageProvider } from './i18n/LanguageProvider'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LanguageProvider>
      {recovery ? <ResetPassword /> : <App />}
    </LanguageProvider>
  </StrictMode>,
)
