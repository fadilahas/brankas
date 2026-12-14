// Shared page chrome: gradient header, mobile search, "Add" bar, empty states, list sections.
import { useEffect, useRef, useState } from 'react'
import { Icon } from './Icons'
import EntryItem from './EntryItem'

export function HeaderAction({ icon, label, onClick, spin, disabled, className = '' }) {
  return (
    <button onClick={onClick} disabled={disabled} aria-label={label} title={label}
      className={`grid h-10 w-10 place-items-center rounded-full text-white transition hover:bg-white/20 active:bg-white/30 disabled:opacity-80 ${className}`}>
      <Icon name={icon} className={`h-[22px] w-[22px] ${spin ? 'animate-spin' : ''}`} />
    </button>
  )
}

export function SearchInput({ query, setQuery, autoFocus, dark }) {
  const ref = useRef()
  useEffect(() => { if (autoFocus) ref.current?.focus() }, [autoFocus])
  return (
    <div className="relative">
      <Icon name="search" className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${dark ? 'text-[#605E5C] dark:text-[#A19F9D]' : 'text-white/80'}`} />
      <input ref={ref} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search" aria-label="Search entries" autoCapitalize="off" autoCorrect="off" spellCheck={false}
        className={`w-full rounded-md py-2 pl-9 pr-9 text-base outline-none transition md:text-sm ${dark ? 'bg-white text-[#323130] shadow-fluent placeholder:text-[#8A8886] focus:ring-2 focus:ring-[#0078D4] dark:bg-[#1B1A19] dark:text-white' : 'bg-white/20 text-white placeholder:text-white/80 focus:bg-white/30'}`} />
      {query && (
        <button onClick={() => setQuery('')} aria-label="Clear search" className={`absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-1.5 ${dark ? 'text-[#605E5C] dark:text-[#C8C6C4]' : 'text-white'}`}>
          <Icon name="close" className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  )
}

/** Gradient header (Microsoft To Do "My Day"-style hero). */
export function PageHeader({ grad, title, subtitle, decor, actions, query, setQuery, forceSearch, children }) {
  const [searchOpen, setSearchOpen] = useState(!!forceSearch || !!query)
  const showSearch = forceSearch || searchOpen
  return (
    <header className={`${grad} relative shrink-0 overflow-hidden text-white`}>
      {decor && <Icon name={decor} className="pointer-events-none absolute -right-6 -top-4 h-44 w-44 text-white/15 md:h-56 md:w-56" strokeWidth={1.2} />}
      <div aria-hidden className="pointer-events-none absolute -bottom-16 left-1/3 h-40 w-72 rounded-full bg-white/10 blur-2xl" />
      <div className="relative mx-auto max-w-4xl px-4 pt-[env(safe-area-inset-top)] md:px-8">
        <div className="flex h-14 items-center justify-between">
          <span className="flex items-center gap-2 text-sm font-semibold tracking-wide md:invisible">
            <img src="/favicon.svg" alt="" className="h-6 w-6 rounded-md ring-1 ring-white/40" />Brankas
          </span>
          <div className="-mr-2 flex items-center">
            {!forceSearch && <HeaderAction icon={showSearch ? 'close' : 'search'} label={showSearch ? 'Close search' : 'Search'} className="md:hidden" onClick={() => { if (showSearch) setQuery(''); setSearchOpen(!showSearch) }} />}
            {actions}
          </div>
        </div>
        <div className="pb-6 pt-2 md:pb-8 md:pt-6">
          <h1 className="text-[28px] font-semibold leading-tight tracking-tight drop-shadow-sm md:text-[34px]">{title}</h1>
          {subtitle && <p className="mt-1 text-[15px] font-medium text-white/90">{subtitle}</p>}
          {showSearch && <div className="mt-4 md:hidden"><SearchInput query={query} setQuery={setQuery} autoFocus /></div>}
          {children}
        </div>
      </div>
    </header>
  )
}

export function AddBar({ label, accent, onClick }) {
  return (
    <div className="sticky bottom-0 z-10 mt-auto bg-gradient-to-t from-[#F3F2F1] via-[#F3F2F1]/95 to-transparent px-4 pb-4 pt-6 dark:from-[#201F1E] dark:via-[#201F1E]/95 md:px-8">
      <button onClick={onClick} className="mx-auto flex h-[52px] w-full max-w-4xl items-center gap-3 rounded-lg bg-white px-4 text-left shadow-fluent2 transition hover:bg-[#FAF9F8] dark:bg-[#2D2C2B] dark:hover:bg-[#353433]">
        <span className={`grid h-7 w-7 place-items-center rounded-full ${accent.btn} text-white`}><Icon name="plus" className="h-4 w-4" strokeWidth={2.2} /></span>
        <span className={`text-[15px] font-medium ${accent.text}`}>{label}</span>
      </button>
    </div>
  )
}

export function EmptyState({ icon, iconCls, title, text }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <span className={`mb-4 grid h-20 w-20 place-items-center rounded-3xl shadow-fluent2 ${iconCls}`}><Icon name={icon} className="h-10 w-10" strokeWidth={1.4} /></span>
      <p className="text-base font-semibold">{title}</p>
      <p className="mt-1 max-w-xs text-sm text-[#605E5C] dark:text-[#A19F9D]">{text}</p>
    </div>
  )
}

export function EntrySection({ title, icon, color, entries, onOpen, children }) {
  return (
    <section className="mb-6">
      {title && (
        <h2 className={`mb-2 flex items-center gap-2 px-1 text-sm font-semibold ${color}`}>
          {icon && <Icon name={icon} className="h-4 w-4" filled={icon === 'star'} />}{title}
          <span className="rounded-full bg-black/5 px-2 py-0.5 text-[11px] font-semibold text-[#605E5C] dark:bg-white/10 dark:text-[#C8C6C4]">{entries.length}</span>
        </h2>
      )}
      {entries.length ? <ul className="space-y-1.5">{entries.map((e) => <EntryItem key={e.id} entry={e} onOpen={onOpen} />)}</ul> : children}
    </section>
  )
}

export const Body = ({ children }) => <div className="mx-auto w-full max-w-4xl flex-1 px-4 pt-5 md:px-8">{children}</div>
