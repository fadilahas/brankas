import { useCallback, useState } from 'react'
import { useVault } from './context/VaultContext'
import LockScreen from './components/LockScreen'
import HomePage from './components/HomePage'
import ListPage from './components/ListPage'
import SearchPage from './components/SearchPage'
import SettingsPage from './components/SettingsPage'
import EntryPanel from './components/EntryPanel'
import { Sidebar, BottomNav } from './components/Navigation'

export default function App() {
  const { status } = useVault()
  if (status === 'loading') return <div className="grid h-[100dvh] place-items-center bg-gradient-to-br from-[#0078D4] to-[#8661C5]"><img src="/favicon.svg" alt="" className="h-16 w-16 animate-pulse rounded-2xl" /></div>
  // Nothing behind the lock screen is mounted, so no decrypted data exists while locked.
  if (status !== 'unlocked') return <LockScreen />
  return <Shell />
}

function Shell() {
  const [page, setPage] = useState('home')
  const [query, setQuery] = useState('')
  const [panel, setPanel] = useState(null) // { entry } | { type }
  const onOpen = useCallback((entry) => setPanel({ entry }), [])
  const onNew = useCallback((type) => setPanel({ type }), [])
  const go = (p) => { setPage(p); document.getElementById('main')?.scrollTo(0, 0) }
  const common = { onOpen, onNew, query, setQuery, setPage: go }

  return (
    <div className="flex h-[100dvh] overflow-hidden bg-[#F3F2F1] text-[#323130] dark:bg-[#201F1E] dark:text-white">
      <Sidebar page={page} setPage={go} query={query} setQuery={setQuery} />
      <main id="main" className="flex min-w-0 flex-1 flex-col overflow-y-auto overscroll-contain pb-[calc(60px+env(safe-area-inset-bottom))] md:pb-0">
        {query.trim() ? <SearchPage {...common} />
          : page === 'home' ? <HomePage {...common} />
          : page === 'settings' ? <SettingsPage {...common} />
          : <ListPage key={page} kind={page} {...common} />}
      </main>
      <BottomNav page={page} setPage={go} setQuery={setQuery} />
      {panel && <EntryPanel key={panel.entry?.id || 'new'} entry={panel.entry} initialType={panel.type} onClose={() => setPanel(null)} />}
    </div>
  )
}
