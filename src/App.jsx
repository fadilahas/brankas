import { useCallback, useEffect, useState } from 'react'
import { useVault } from './context/VaultContext'
import { usePrefs } from './context/PrefsContext'
import { useToast } from './context/ToastContext'
import { UIContext } from './context/UIContext'
import { takeShared } from './services/ShareService'
import Splash from './components/Splash'
import LockScreen from './components/LockScreen'
import { HomePage, TypePage, ListsPage, ListPage, SearchPage, HealthPage } from './components/Pages'
import ScanPage from './components/ScanPage'
import EntrySheet from './components/EntrySheet'
import SettingsSheet from './components/SettingsSheet'
import ListSheet from './components/ListSheet'
import BellSheet from './components/BellSheet'
import { BottomNav, Sidebar } from './components/Navigation'

const SPLASH_MS = 3000 // opening splash: 3 seconds

export default function App() {
  const { status } = useVault()
  const [splash, setSplash] = useState(true)
  useEffect(() => { const t = setTimeout(() => setSplash(false), SPLASH_MS); return () => clearTimeout(t) }, [])
  if (splash || status === 'loading') return <div className="app"><Splash /></div>
  // Nothing behind the lock screen is mounted, so no decrypted data exists while locked.
  if (status !== 'unlocked') return <div className="app"><LockScreen /></div>
  return <Shell />
}

const MAIN = ['home', 'notes', 'passwords', 'lists']

function Shell() {
  const v = useVault()
  const prefs = usePrefs()
  const toast = useToast()
  const [page, setPage] = useState({ p: 'home' })
  const [stack, setStack] = useState([])
  const [menu, setMenu] = useState(false)
  const [sheet, setSheet] = useState(null) // { k:'entry', entry?, init? } | { k:'settings' } | { k:'bell' } | { k:'list', list? }
  const tab = MAIN.includes(page.p) ? page.p : stack.find((s) => MAIN.includes(s.p))?.p || 'home'

  const go = useCallback((p, o = {}) => {
    setMenu(false)
    if (o.push) setStack((s) => [...s, page]); else setStack([])
    setPage({ p, ...o.s })
    document.getElementById('scr')?.scrollTo(0, 0)
  }, [page])
  const back = () => { const b = stack[stack.length - 1] || { p: tab }; setStack((s) => s.slice(0, -1)); setPage(b) }

  // "Share to Brankas": text handed over by the service worker opens a prefilled note (only after unlock).
  useEffect(() => {
    const t = takeShared()
    if (t && prefs.share) setSheet({ k: 'entry', init: { type: 'note', content: t, title: t.split('\n')[0].slice(0, 60) } })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // A deleted list falls back to Lists.
  useEffect(() => { if (page.p === 'list' && !(v.settings.lists || []).some((l) => l.id === page.id)) { setPage({ p: 'lists' }); setStack([]) } }, [page, v.settings.lists])

  const ui = {
    openEntry: (entry) => { setMenu(false); setSheet({ k: 'entry', entry }) },
    openSettings: () => setSheet({ k: 'settings' }),
    openBell: () => setSheet({ k: 'bell' }),
    openHealth: () => go('health', { push: true }),
    newList: () => setSheet({ k: 'list' }),
    editList: (list) => setSheet({ k: 'list', list }),
    lock: () => v.lock(),
    syncNow: async () => {
      const ok = v.settings.syncUrl && v.settings.syncToken
      if (!ok) { toast('Set up Google Sheets backup first', 'info'); setSheet({ k: 'settings' }); return }
      try { await v.backup(); toast('Backup to Google Sheet successful', 'success') } catch (e) { toast(e.message || 'Backup failed', 'error', 4500) }
    }
  }
  const add = () => { setMenu(false); setSheet({ k: 'entry', init: { type: 'password' } }) }
  const scan = () => { prefs.setPrefs({ scanSeen: true }); go('scan', { push: true }) }
  const search = () => go('search', { push: true })
  const lists = v.settings.lists || []

  let body
  switch (page.p) {
    case 'home': body = <HomePage />; break
    case 'notes': body = <TypePage type="note" />; break
    case 'passwords': body = <TypePage type="password" />; break
    case 'lists': body = <ListsPage onList={(id) => go('list', { push: true, s: { id } })} />; break
    case 'list': body = <ListPage id={page.id} onBack={back} />; break
    case 'search': body = <SearchPage onBack={back} />; break
    case 'health': body = <HealthPage onBack={back} />; break
    case 'scan': body = <ScanPage onBack={back} onSaved={() => go('passwords')} />; break
    default: body = null
  }
  const main = MAIN.includes(page.p)

  return (
    <UIContext.Provider value={ui}>
      <div className="app">
        <Sidebar tab={tab} listId={page.p === 'list' ? page.id : null} lists={lists} go={go} openList={(id) => go('list', { s: { id } })} onAdd={add} onScan={scan} onSearch={search} onSettings={ui.openSettings} onNewList={ui.newList} />
        <main className="main">
          <div className={`scr ${main ? '' : 'noPad'}`} id="scr" key={page.p + (page.id || '')}><div className="pgw">{body}</div></div>
          {main && <BottomNav tab={tab} go={go} menu={menu} setMenu={setMenu} onAdd={add} onScan={scan} onSearch={search} scanSeen={!!prefs.scanSeen} vibrate={prefs.vibrate} />}
        </main>
        {sheet?.k === 'entry' && <EntrySheet key={sheet.entry?.id || 'new'} entry={sheet.entry} init={sheet.init} onClose={() => setSheet(null)} />}
        {sheet?.k === 'settings' && <SettingsSheet onClose={() => setSheet(null)} onHealth={ui.openHealth} />}
        {sheet?.k === 'bell' && <BellSheet onClose={() => setSheet(null)} />}
        {sheet?.k === 'list' && <ListSheet list={sheet.list} onClose={() => setSheet(null)} onSaved={(id) => { if (!sheet.list) go('list', { push: true, s: { id } }) }} onDeleted={() => go('lists')} />}
      </div>
    </UIContext.Provider>
  )
}
