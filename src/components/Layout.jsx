// Shared page chrome on a plain white/black canvas: top bar (brand on phone, search, sync, lock), title block, add bar, empty states.
import { useEffect, useRef, useState } from 'react'
import { Icon } from './Icons'
import EntryItem from './EntryItem'
import { useVault } from '../context/VaultContext'
import { useToast } from '../context/ToastContext'
import { usePrefs } from '../context/PrefsContext'
import { useUI } from '../context/UIContext'
import { neutralTint } from '../theme'

/** Click-to-Sync: ciphertext from IndexedDB → re-encrypted bundle → POST to Apps Script. */
export function useSync() {
  const { backup, settings } = useVault()
  const toast = useToast()
  const { openSettings } = useUI()
  const [syncing, setSyncing] = useState(false)
  const sync = async () => {
    if (syncing) return
    if (!settings.syncUrl || !settings.syncToken) { toast('Set up Google Sheets sync first', 'info'); return openSettings() }
    setSyncing(true)
    try { await backup(); toast('Backup to Google Sheet successful!', 'success') }
    catch (e) { toast(`Backup failed: ${e.message}`, 'error', 5000) }
    finally { setSyncing(false) }
  }
  return { syncing, sync }
}

export function HeaderAction({ icon, label, onClick, spin, disabled, className = '' }) {
  return (
    <button onClick={onClick} disabled={disabled} aria-label={label} title={label}
      className={`grid h-10 w-10 place-items-center rounded-full transition hover:bg-black/5 active:bg-black/10 disabled:opacity-80 dark:hover:bg-white/10 dark:active:bg-white/15 ${className}`}>
      <Icon name={icon} className={`h-[22px] w-[22px] ${spin ? 'animate-spin' : ''}`} />
    </button>
  )
}

/** AIO Search — always searches ALL data, whichever page/list is open. */
export function SearchInput({ query, setQuery, autoFocus }) {
  const ref = useRef()
  const { dark, alpha } = usePrefs()
  useEffect(() => { if (autoFocus) ref.current?.focus() }, [autoFocus])
  return (
    <div className="relative">
      <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#605E5C] dark:text-[#A19F9D]" />
      <input ref={ref} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="AIO Search" aria-label="AIO Search — search all data" autoCapitalize="off" autoCorrect="off" spellCheck={false}
        style={{ background: neutralTint(dark, alpha) }}
        className="w-full rounded-md border border-black/10 py-2 pl-9 pr-9 text-base outline-none transition placeholder:italic placeholder:text-[#605E5C] focus:border-[#0078D4] focus:ring-1 focus:ring-[#0078D4] dark:border-white/15 dark:placeholder:text-[#A19F9D] md:text-sm" />
      {query && (
        <button onClick={() => setQuery('')} aria-label="Clear search" className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-1.5 text-[#605E5C] dark:text-[#C8C6C4]">
          <Icon name="close" className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  )
}

/** Top bar + title. No coloured block: it sits directly on the page background. */
export function PageHeader({ title, subtitle, actions, query, setQuery, forceSearch }) {
  const { openSettings } = useUI()
  const { lock } = useVault()
  const { sync, syncing } = useSync()
  const [searchOpen, setSearchOpen] = useState(!!query)
  const showSearch = forceSearch || searchOpen
  return (
    <header className="shrink-0">
      <div className="mx-auto max-w-3xl px-4 pt-[max(0.75rem,env(safe-area-inset-top))] md:px-8">
        <div className="flex h-12 items-center justify-between">
          {/* Phone: logo + "Brankas" opens Settings (desktop has the same button in the sidebar) */}
          <button onClick={openSettings} aria-label="Open settings" className="-ml-1 flex items-center gap-2.5 rounded-lg px-1 py-1 md:invisible">
            <img src="/favicon.svg" alt="" className="h-9 w-9 rounded-[10px]" />
            <span className="text-2xl leading-none">Brankas</span>
          </button>
          <div className="-mr-2 flex items-center">
            {!forceSearch && <HeaderAction icon={showSearch ? 'close' : 'search'} label={showSearch ? 'Close search' : 'AIO Search'} className="md:hidden" onClick={() => { if (showSearch) setQuery(''); setSearchOpen(!showSearch) }} />}
            {actions}
            <HeaderAction icon="sync" label={syncing ? 'Backing up…' : 'Back up to Google Sheet'} onClick={sync} spin={syncing} disabled={syncing} />
            <HeaderAction icon="lock" label="Lock now" onClick={lock} />
          </div>
        </div>
        <div className="pb-1 pt-2 md:pt-5">
          <h1 className="text-[1.625rem] leading-tight md:text-[2.125rem]">{title}</h1>
          {subtitle && <div className="mt-1 text-[0.9375rem] text-[#605E5C] dark:text-[#A19F9D]">{subtitle}</div>}
          {showSearch && <div className="mt-4 md:hidden"><SearchInput query={query} setQuery={setQuery} autoFocus /></div>}
        </div>
      </div>
    </header>
  )
}

export function AddBar({ label, accent, onClick }) {
  const { dark, alpha } = usePrefs()
  return (
    <div className="sticky bottom-0 z-10 mt-auto bg-gradient-to-t from-white via-white/95 to-transparent px-4 pb-4 pt-6 dark:from-black dark:via-black/95 md:px-8">
      <button onClick={onClick} style={{ background: `linear-gradient(${neutralTint(dark, alpha)},${neutralTint(dark, alpha)}), ${dark ? '#000' : '#fff'}` }}
        className="mx-auto flex h-[52px] w-full max-w-3xl items-center gap-3 rounded-lg border-[1.5px] border-dashed border-black/30 px-4 text-left transition hover:brightness-95 dark:border-white/30">
        <span className={`grid h-7 w-7 place-items-center rounded-full ${accent.btn} text-white`}><Icon name="plus" className="h-4 w-4" strokeWidth={2.2} /></span>
        <span className="text-[0.9375rem]">{label}</span>
      </button>
    </div>
  )
}

export function EmptyState({ icon, grad, title, text }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <span className={`mb-4 grid h-20 w-20 place-items-center rounded-3xl text-white shadow-fluent2 ${grad}`}><Icon name={icon} className="h-10 w-10" strokeWidth={1.4} /></span>
      <p className="text-base">{title}</p>
      <p className="mt-1 max-w-xs text-sm text-[#605E5C] dark:text-[#A19F9D]">{text}</p>
    </div>
  )
}

export function EntrySection({ title, icon, color, entries, onOpen, children }) {
  return (
    <section className="mb-6">
      {title && (
        <h2 className="mb-2 flex items-center gap-2 px-1 text-sm" style={{ color }}>
          {icon && <Icon name={icon} className="h-4 w-4" filled={icon === 'star'} />}{title}
          <span className="rounded-full bg-black/5 px-2 py-0.5 text-[0.6875rem] text-[#605E5C] dark:bg-white/10 dark:text-[#C8C6C4]">{entries.length}</span>
        </h2>
      )}
      {entries.length ? <ul className="space-y-1.5">{entries.map((e) => <EntryItem key={e.id} entry={e} onOpen={onOpen} />)}</ul> : children}
    </section>
  )
}

export const Body = ({ children }) => <div className="mx-auto w-full max-w-3xl flex-1 px-4 pt-4 md:px-8">{children}</div>
