import { useCallback, useEffect, useState } from 'react'
import { useVault } from './context/VaultContext'
import { UIContext } from './context/UIContext'
import { usePrefs } from './context/PrefsContext'
import { accentColor, paneColor, shade } from './theme'
import Splash from './components/Splash'
import LockScreen from './components/LockScreen'
import HomePage from './components/HomePage'
import ListPage from './components/ListPage'
import ListsPage from './components/ListsPage'
import SearchPage from './components/SearchPage'
import SettingsPanel from './components/SettingsPanel'
import EntryPanel from './components/EntryPanel'
import ListModal from './components/ListModal'
import { Sidebar, BottomNav } from './components/Navigation'

const SPLASH_MS = 2000 // opening splash: exactly 2 seconds in total

export default function App() {
  const { status } = useVault()
  const [splash, setSplash] = useState(true)
  useEffect(() => { const t = setTimeout(() => setSplash(false), SPLASH_MS); return () => clearTimeout(t) }, [])
  if (splash || status === 'loading') return <Splash />
  // Nothing behind the lock screen is mounted, so no decrypted data exists while locked.
  if (status !== 'unlocked') return <LockScreen />
  return <Shell />
}

function Shell() {
  const { settings } = useVault()
  const { dark } = usePrefs()
  const [page, setPage] = useState('home') // home | favourites | notes | passwords | lists | list:<id>
  const [query, setQuery] = useState('')
  const [panel, setPanel] = useState(null) // { entry } | { init }
  const [listModal, setListModal] = useState(null) // {} (new) | { list }
  const [settingsOpen, setSettingsOpen] = useState(false)

  const onOpen = useCallback((entry) => setPanel({ entry }), [])
  const onNew = useCallback((init) => setPanel({ init }), [])
  const go = (p) => { setPage(p); document.getElementById('main')?.scrollTo(0, 0) }
  // A deleted list falls back to Home.
  useEffect(() => { if (page.startsWith('list:') && !(settings.lists || []).some((l) => l.id === page.slice(5))) setPage('home') }, [page, settings.lists])

  const common = { onOpen, onNew, query, setQuery, setPage: go, onNewList: () => setListModal({}), onEditList: (list) => setListModal({ list }) }
  // Page colour: light mode tints the whole right pane; dark mode stays black and only the accents are coloured.
  const pg = query.trim() ? 'home' : page
  const base = paneColor(pg, settings.lists || [])
  const paneStyle = { '--accent': accentColor(pg, settings.lists || [], true), '--pane-bg': dark ? '#000' : shade(base, 0.12), background: dark ? '#000' : `linear-gradient(180deg, ${base}, ${shade(base, 0.12)})` }
  const ui = { openSettings: () => setSettingsOpen(true) }

  return (
    <UIContext.Provider value={ui}>
      <div className="flex h-[100dvh] overflow-hidden bg-white text-[#201F1E] dark:bg-black dark:text-white">
        <Sidebar page={page} setPage={go} query={query} setQuery={setQuery} onNewList={common.onNewList} onSettings={ui.openSettings} />
        <main id="main" style={paneStyle} className="flex min-w-0 flex-1 flex-col overflow-y-auto overscroll-contain pb-[calc(62px+env(safe-area-inset-bottom))] md:pb-0">
          {query.trim() ? <SearchPage {...common} />
            : page === 'home' ? <HomePage {...common} />
            : page === 'lists' ? <ListsPage {...common} />
            : <ListPage key={page} kind={page} {...common} />}
        </main>
        <BottomNav page={page} setPage={go} setQuery={setQuery} />
        {panel && <EntryPanel key={panel.entry?.id || 'new'} entry={panel.entry} init={panel.init} onClose={() => setPanel(null)} />}
        {listModal && <ListModal list={listModal.list} onClose={() => setListModal(null)} onSaved={(id) => { if (!listModal.list) go('list:' + id) }} />}
        {settingsOpen && <SettingsPanel onClose={() => setSettingsOpen(false)} />}
      </div>
    </UIContext.Provider>
  )
}
