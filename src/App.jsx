import { useCallback, useEffect, useState } from 'react'
import { useVault } from './context/VaultContext'
import { UIContext } from './context/UIContext'
import { usePrefs } from './context/PrefsContext'
import { useWallpaperUrl } from './hooks/useWallpaper'
import { accentColor, paneColor } from './theme'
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
  const searching = !!query.trim() && page !== 'home' // on Home, results appear inline under the big search box
  const pg = searching ? 'home' : page
  const wallpaper = useWallpaperUrl()
  const onWp = page === 'home' && !!wallpaper
  const base = paneColor(pg, settings.lists || [])
  const paneStyle = {
    '--accent': accentColor(pg, settings.lists || [], true),
    '--bar': onWp ? (dark ? 'rgba(28,28,30,.88)' : 'rgba(24,28,52,.78)') : dark ? '#1C1C1E' : `color-mix(in srgb, ${base} 66%, #000)`,
    '--fade': onWp ? 'none' : `linear-gradient(to top, ${dark ? '#000' : base} 60%, transparent)`,
    // Home wallpaper (device-local photo) only on Home; every other page stays a plain colour.
    background: onWp ? `linear-gradient(${dark ? 'rgba(0,0,0,.4),rgba(0,0,0,.4)' : 'rgba(0,0,0,.3),rgba(0,0,0,.1) 45%,rgba(0,0,0,.18)'}), url("${wallpaper}") center/cover` : dark ? '#000' : base
  }
  // Status bar / browser chrome follows the pane colour (iOS: black-translucent bar shows the pane behind it).
  useEffect(() => { document.querySelectorAll('meta[name="theme-color"]').forEach((m) => { m.removeAttribute('media'); m.setAttribute('content', dark ? '#000000' : base) }) }, [dark, base])
  const ui = { openSettings: () => setSettingsOpen(true) }

  return (
    <UIContext.Provider value={ui}>
      <div className="flex h-[100dvh] overflow-hidden bg-white text-[#201F1E] dark:bg-black dark:text-white">
        <Sidebar page={page} setPage={go} query={query} setQuery={setQuery} onNewList={common.onNewList} onSettings={ui.openSettings} />
        <main id="main" style={paneStyle} className={`${onWp ? 'wp ' : ''}flex min-w-0 flex-1 flex-col overflow-y-auto overscroll-contain pb-[calc(62px+env(safe-area-inset-bottom))] md:pb-0`}>
          {searching ? <SearchPage {...common} />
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
