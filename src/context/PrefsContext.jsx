/**
 * PrefsContext — non-sensitive DISPLAY preferences, kept in localStorage so they also apply on the
 * lock screen: display name, theme (light/dark/auto), text size, unlock sound, vibration, share-target switch.
 * (No passwords, notes or keys are ever stored here.)
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

const KEY = 'brankas:prefs'
export const DEFAULT_PREFS = { name: 'Brankas Owner', theme: 'auto', textSize: 'm', unlockSound: true, vibrate: true, share: true, scanSeen: false }
export const TEXT_SIZES = { s: 14, m: 16, l: 18, xl: 20 }

const load = () => {
  try {
    const { wallpaper, wpRev, ...p } = JSON.parse(localStorage.getItem(KEY) || '{}') // wallpaper prefs were removed in v3
    return { ...DEFAULT_PREFS, ...p }
  } catch { return DEFAULT_PREFS }
}
const mq = () => window.matchMedia('(prefers-color-scheme: dark)')
const isDark = (p) => p.theme === 'dark' || (p.theme === 'auto' && mq().matches)

const Ctx = createContext(null)
export const usePrefs = () => useContext(Ctx)

export function PrefsProvider({ children }) {
  const [prefs, setPrefsState] = useState(load)
  const [sysDark, setSysDark] = useState(() => mq().matches)
  const dark = prefs.theme === 'dark' || (prefs.theme === 'auto' && sysDark)

  useEffect(() => { const m = mq(), f = (e) => setSysDark(e.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, [])

  // Apply to <html>: dark class, root font-size (all text is rem-based, so it scales), browser UI colour.
  useEffect(() => {
    const el = document.documentElement
    el.classList.toggle('dark', dark)
    el.style.fontSize = (TEXT_SIZES[prefs.textSize] || 16) + 'px'
    el.style.backgroundColor = dark ? '#08071A' : '#F3F2FF'
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => { m.removeAttribute('media'); m.setAttribute('content', dark ? '#08071A' : '#F3F2FF') })
  }, [dark, prefs.textSize])

  const setPrefs = useCallback((patch) => setPrefsState((p) => {
    const next = { ...p, ...patch }
    if ('name' in patch) next.name = String(patch.name).slice(0, 40)
    try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* private mode: keep in memory only */ }
    return next
  }), [])

  const value = useMemo(() => ({ ...prefs, dark, displayName: prefs.name.trim() || DEFAULT_PREFS.name, setPrefs }), [prefs, dark, setPrefs])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
