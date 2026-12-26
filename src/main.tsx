import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './style/global.css'
import './style/interface.css'
import { recovery } from './features/auth/useAdminSession'
import { ResetPassword } from './features/auth/PasswordRecovery'
import App from './App.tsx'
import { LanguageProvider } from './i18n/LanguageProvider'

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    void navigator.serviceWorker.register("/sw.js").catch(() => {
      // 일반 브라우저 탭에서도 동일한 온라인 기능을 사용해요.
    })
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LanguageProvider>
      {recovery ? <ResetPassword /> : <App />}
    </LanguageProvider>
  </StrictMode>,
)
