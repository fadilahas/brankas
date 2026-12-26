// Small snackbar. Only transform/opacity animate; announced politely to screen readers.
import { createContext, useCallback, useContext, useRef, useState } from 'react'

const ToastCtx = createContext(() => {})
export const useToast = () => useContext(ToastCtx)

export function ToastProvider({ children }) {
  const [t, setT] = useState({ msg: '', on: false, type: 'info' })
  const timer = useRef()
  const show = useCallback((msg, type = 'info', ms = 2600) => {
    clearTimeout(timer.current)
    setT({ msg, on: true, type })
    timer.current = setTimeout(() => setT((x) => ({ ...x, on: false })), ms)
  }, [])
  return (
    <ToastCtx.Provider value={show}>
      {children}
      <div className={`toast ${t.on ? 'on' : ''} ${t.type}`} role="status" aria-live="polite">{t.msg}</div>
    </ToastCtx.Provider>
  )
}
