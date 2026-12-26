import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { PrefsProvider } from './context/PrefsContext'
import { VaultProvider } from './context/VaultContext'
import { ToastProvider } from './context/ToastContext'
import { initShare } from './services/ShareService'
import App from './App'
import './ui.css'

// Capture the install prompt early (Android/desktop Chrome) so Settings can offer "Install app".
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); window.__bip = e })

initShare().finally(() => {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <PrefsProvider>
        <ToastProvider>
          <VaultProvider>
            <App />
          </VaultProvider>
        </ToastProvider>
      </PrefsProvider>
    </StrictMode>
  )
})
