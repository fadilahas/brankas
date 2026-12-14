import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { VaultProvider } from './context/VaultContext'
import { ToastProvider } from './context/ToastContext'
import App from './App'
import './index.css'

// Capture the install prompt early (Android/desktop Chrome) so Settings can offer "Install app".
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); window.__bip = e })

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ToastProvider>
      <VaultProvider>
        <App />
      </VaultProvider>
    </ToastProvider>
  </StrictMode>
)
