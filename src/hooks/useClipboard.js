// Copies text and auto-clears the clipboard after `clearAfterMs` (best effort:
// browsers only allow clipboard writes while the page is focused).
import { useCallback, useRef } from 'react'
import { useToast } from '../context/ToastContext'

export function useClipboard(clearAfterMs = 30_000) {
  const toast = useToast()
  const timer = useRef()
  return useCallback(async (text, label = 'Copied') => {
    try {
      await navigator.clipboard.writeText(text)
      toast(`${label} — clipboard clears in ${clearAfterMs / 1000}s`, 'success')
      clearTimeout(timer.current)
      timer.current = setTimeout(() => {
        if (document.hasFocus()) navigator.clipboard.writeText('').catch(() => {})
      }, clearAfterMs)
    } catch {
      toast('Clipboard access was blocked', 'error')
    }
  }, [toast, clearAfterMs])
}
