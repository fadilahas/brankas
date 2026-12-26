import { useEffect } from 'react'
import { Icon, Mark } from './Icons'
import { CREDIT, listHex } from '../theme'

const TABS = [['home', 'home', 'Home'], ['notes', 'note', 'Notes'], null, ['passwords', 'lock', 'Passwords'], ['lists', 'list', 'Lists']]

/** Floating pill nav + the + menu (Add entry, Scan screenshot, Search). Phone only. */
export function BottomNav({ tab, go, menu, setMenu, onAdd, onScan, onSearch, scanSeen, vibrate }) {
  useEffect(() => {
    if (!menu) return
    const k = (e) => e.key === 'Escape' && setMenu(false)
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [menu, setMenu])
  const toggle = () => { if (!menu && vibrate) try { navigator.vibrate?.(15) } catch { /* unsupported */ } setMenu(!menu) } // vibrate ONLY on the + button
  return (
    <>
      <div className={`mov ${menu ? 'open' : ''}`} onClick={() => setMenu(false)} aria-hidden="true" />
      <button className="opt pr" style={{ '--tx': '96px', left: 46 }} onClick={onAdd} aria-label="Add entry" tabIndex={menu ? 0 : -1}><Icon name="plus" /></button>
      <button className="opt pr" style={{ '--tx': '0px', left: 'calc(50% - 35px)', bottom: 172 }} onClick={onScan} aria-label="Scan screenshot" tabIndex={menu ? 0 : -1}><Icon name="scan" /></button>
      <button className="opt pr" style={{ '--tx': '-96px', right: 46 }} onClick={onSearch} aria-label="Search everything" tabIndex={menu ? 0 : -1}><Icon name="search" /></button>
      {!scanSeen && <div className="tip">New: scan a screenshot</div>}
      <nav className="nav" aria-label="Main">
        {TABS.map((t, i) => t ? (
          <button key={t[0]} className={tab === t[0] ? 'on' : ''} onClick={() => go(t[0])} aria-current={tab === t[0] ? 'page' : undefined}><Icon name={t[1]} />{t[2]}</button>
        ) : (
          <button key="fab" className={`fab pr ${menu ? 'open' : ''}`} onClick={toggle} aria-label={menu ? 'Close menu' : 'Add'} aria-expanded={menu}><Icon name="plus" /></button>
        ))}
      </nav>
    </>
  )
}

/** Desktop / tablet sidebar. */
export function Sidebar({ tab, listId, lists, go, openList, onAdd, onScan, onSearch, onSettings, onNewList }) {
  const items = [['home', 'home', 'Home'], ['notes', 'note', 'Notes'], ['passwords', 'lock', 'Passwords'], ['lists', 'list', 'Lists']]
  return (
    <aside className="side" aria-label="Sidebar">
      <button className="br pr" onClick={onSettings} aria-label="Open settings"><Mark size={38} /><div><b>Brankas</b><small>made by fadilahas</small></div></button>
      <button className="sidebtn pr" onClick={onAdd}><Icon name="plus" className="ic" />Add entry</button>
      <button className="sidebtn pr" onClick={onScan}><Icon name="scan" className="ic" />Scan screenshot</button>
      <button className="sidebtn pr" onClick={onSearch}><Icon name="search" className="ic" />Search</button>
      <div className="sidelabel">Browse</div>
      {items.map(([k, ic, l]) => <button key={k} className={`sidebtn pr ${tab === k && !listId ? 'on' : ''}`} onClick={() => go(k)}><Icon name={ic} className="ic" />{l}</button>)}
      <div className="sidelabel">My lists</div>
      {lists.map((l) => <button key={l.id} className={`sidebtn pr ${listId === l.id ? 'on' : ''}`} onClick={() => openList(l.id)}><span className="cdot" style={{ background: listHex(l.color) }} /><span className="ell">{l.name}</span></button>)}
      <button className="sidebtn pr" onClick={onNewList}><Icon name="plus" className="ic" />New list</button>
      <div style={{ marginTop: 'auto', fontSize: '.625rem', color: 'var(--mut)', padding: '12px 8px 0', lineHeight: 1.4 }}>{CREDIT}</div>
    </aside>
  )
}
