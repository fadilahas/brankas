// Fluent-style snackbar notifications.
import { createContext, useCallback, useContext, useRef, useState } from 'react'
import { Icon } from '../components/Icons'

const ToastCtx = createContext(() => {})
export const useToast = () => useContext(ToastCtx)

const STYLES = {
  success: 'bg-[#107C10]',
  error: 'bg-[#C50F1F]',
  info: 'bg-[#323130] dark:bg-[#3B3A39]'
}
const ICONS = { success: 'checkCircle', error: 'error', info: 'info' }

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null)
  const timer = useRef()
  const show = useCallback((message, type = 'info', ms = 3200) => {
    clearTimeout(timer.current)
    setToast({ message, type, k: Date.now() })
    timer.current = setTimeout(() => setToast(null), ms)
  }, [])
  return (
    <ToastCtx.Provider value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[calc(76px+env(safe-area-inset-bottom))] z-[70] flex justify-center px-4 md:bottom-8">
        {toast && (
          <div key={toast.k} role="status" className={`pointer-events-auto flex max-w-md animate-rise items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-white shadow-fluent3 ${STYLES[toast.type]}`}>
            <Icon name={ICONS[toast.type]} className="h-5 w-5 shrink-0" />
            <span>{toast.message}</span>
          </div>
        )}
      </div>
    </ToastCtx.Provider>
  )
}
