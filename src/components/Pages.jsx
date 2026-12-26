import { useEffect, useMemo, useState } from 'react'
import { useVault } from '../context/VaultContext'
import { usePrefs } from '../context/PrefsContext'
import { useUI } from '../context/UIContext'
import { greetingFor, fmtDate, fmtTime, listHex, plural } from '../theme'
import { verdict } from '../services/HealthService'
import { Icon, Mark, Dial } from './Icons'
import EntryCard from './EntryCard'

export const Header = ({ title, onBack }) => (
  <div className="pg">{onBack && <button className="back pr" onClick={onBack} aria-label="Back"><Icon name="back" /></button>}<h2>{title}</h2></div>
)
const Empty = ({ icon, title, children }) => <div className="emp"><div className="big"><Icon name={icon} /></div><b>{title}</b>{children}</div>
const Cards = ({ list, onOpen }) => list.map((e, i) => <EntryCard key={e.id} e={e} i={i} onOpen={onOpen} />)
const byDate = (a, b) => b.updatedAt - a.updatedAt

export function HomePage() {
  const { entries, health, settings, sync } = useVault()
  const { displayName } = usePrefs()
  const ui = useUI()
  const favs = useMemo(() => entries.filter((e) => e.favorite).sort(byDate), [entries])
  const due = entries.filter((e) => e.due || e.tasks?.length).length
  const score = health ? health.score : 100
  const weak = health?.weak.length || 0, reused = Math.ceil((health?.reused.length || 0) / 2), old = health?.old.length || 0
  const status = sync === 'syncing' ? 'Backing up…' : sync === 'error' ? 'Backup failed. Tap the cloud to retry' : settings.lastBackupAt ? `Backed up at ${fmtTime(settings.lastBackupAt)}` : 'Not backed up yet'
  const dot = sync === 'error' ? 'var(--bad)' : sync === 'syncing' || sync === 'pending' ? 'var(--brass)' : settings.lastBackupAt ? 'var(--ok)' : 'var(--mut)'
  return (
    <>
      <div className="hd">
        <button className="br pr" onClick={ui.openSettings} aria-label="Open settings"><Mark size={38} /><div><b>Brankas</b><small>made by fadilahas</small></div></button>
        <div className="ib">
          <button className="pr" onClick={ui.openBell} aria-label="Reminders"><Icon name="bell" />{due > 0 && <s className="dot" style={{ background: 'var(--bad)' }} />}</button>
          <button className="pr" onClick={ui.syncNow} aria-label="Back up now"><Icon name="cloud" className={sync === 'syncing' ? 'pulse' : ''} /><s className="dot" style={{ background: dot }} /></button>
          <button className="pr" onClick={ui.lock} aria-label="Lock vault"><Icon name="lock" /></button>
        </div>
      </div>
      <h1>{greetingFor()},<br />{displayName}</h1>
      <div className="dt">{fmtDate(Date.now())}</div>
      <button className="hero pr in" onClick={ui.openHealth} aria-label="Open security health">
        <Dial size={96} score={score} />
        <div><h3>{verdict(score)}</h3><p>{weak} weak, {reused} duplicate, {old} old</p><span className="fix">Fix issues</span></div>
      </button>
      <div className="st"><b style={{ background: dot }} /><span>{status}</span><u>{settings.autoBackup ? 'Auto backup on' : 'Auto backup off'}</u></div>
      <div className="sec"><Icon name="star" />Favourites<em>{favs.length}</em></div>
      {favs.length ? <Cards list={favs} onOpen={ui.openEntry} /> : <Empty icon="star" title="No favourites yet">Tap the star on any entry to pin it here.</Empty>}
    </>
  )
}

export function TypePage({ type }) {
  const { entries } = useVault()
  const ui = useUI()
  const list = useMemo(() => entries.filter((e) => e.type === type).sort(byDate), [entries, type])
  const pw = type === 'password'
  return (
    <>
      <Header title={pw ? 'Passwords' : 'Notes'} />
      <div className="dt" style={{ paddingTop: 0, marginBottom: 10 }}>{plural(list.length, pw ? 'password' : 'note')}, encrypted</div>
      {list.length ? <Cards list={list} onOpen={ui.openEntry} /> : <Empty icon={pw ? 'lock' : 'note'} title="Nothing here yet">Tap + to add your first {pw ? 'password' : 'note'}.</Empty>}
    </>
  )
}

export function ListsPage({ onList }) {
  const { entries, settings } = useVault()
  const ui = useUI()
  const lists = settings.lists || []
  return (
    <>
      <Header title="Lists" />
      <button className="cd pr in" onClick={ui.newList} style={{ background: 'var(--indT)', borderColor: 'transparent' }}>
        <div className="ci" style={{ background: 'var(--ind)', color: '#fff' }}><Icon name="plus" /></div>
        <div className="t"><b style={{ fontFamily: 'PJ', color: 'var(--acc)' }}>New list</b><small style={{ fontFamily: 'PJ' }}>Group entries with a name and colour</small></div>
      </button>
      {lists.map((l, i) => {
        const n = entries.filter((e) => e.listId === l.id).length, c = listHex(l.color)
        return (
          <button key={l.id} className="cd pr in" style={{ animationDelay: `${Math.min(i + 1, 8) * 35}ms` }} onClick={() => onList(l.id)}>
            <div className="ci" style={{ background: c + '22', color: c }}><Icon name="list" /></div>
            <div className="t"><b><span className="ell">{l.name}</span></b><small style={{ fontFamily: 'PJ' }}>{plural(n, 'entry')}</small></div>
            <Icon name="chev" className="chv" />
          </button>
        )
      })}
    </>
  )
}

export function ListPage({ id, onBack }) {
  const { entries, settings } = useVault()
  const ui = useUI()
  const l = (settings.lists || []).find((x) => x.id === id)
  const list = entries.filter((e) => e.listId === id).sort(byDate)
  return (
    <>
      <Header title={l?.name || 'List'} onBack={onBack} />
      <div className="srow" style={{ padding: '0 20px 8px' }}>
        <button className="chip pr" onClick={() => ui.editList(l)}><Icon name="type" className="mini" />Rename or delete</button>
      </div>
      {list.length ? <Cards list={list} onOpen={ui.openEntry} /> : <Empty icon="list" title="This list is empty">Add an entry and choose “{l?.name}”.</Empty>}
    </>
  )
}

export function SearchPage({ onBack }) {
  const { entries, settings } = useVault()
  const ui = useUI()
  const [q, setQ] = useState('')
  const [dq, setDq] = useState('')
  useEffect(() => { const t = setTimeout(() => setDq(q.trim().toLowerCase()), 120); return () => clearTimeout(t) }, [q])
  // Searches title, username, note/content, visible tasks and list name. Never password values or hidden tasks.
  const res = useMemo(() => {
    if (!dq) return []
    const lists = settings.lists || []
    return entries.filter((e) => {
      const ln = lists.find((l) => l.id === e.listId)?.name || ''
      const hay = [e.title, e.username, e.content, e.note, ln, ...(e.tasks || []).filter((t) => !t.hidden).map((t) => t.text)].join(' ').toLowerCase()
      return hay.includes(dq)
    }).sort(byDate)
  }, [dq, entries, settings.lists])
  return (
    <>
      <Header title="Search" onBack={onBack} />
      <label className="sr"><Icon name="search" /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search titles, usernames, notes, lists" autoComplete="off" aria-label="Search everything" /></label>
      <div style={{ marginTop: 12 }}>
        {!dq ? <Empty icon="search" title="Search everything">Passwords themselves are never searched.</Empty>
          : res.length ? <><div className="dt" style={{ marginBottom: 8 }}>{plural(res.length, 'result')}</div><Cards list={res} onOpen={ui.openEntry} /></>
          : <Empty icon="search" title="No results">Try another word.</Empty>}
      </div>
    </>
  )
}

export function HealthPage({ onBack }) {
  const { entries, health } = useVault()
  const ui = useUI()
  if (!health) return <><Header title="Security health" onBack={onBack} /><Empty icon="shield" title="Checking…">Looking at your passwords on this device.</Empty></>
  const by = (ids) => ids.map((id) => entries.find((e) => e.id === id)).filter(Boolean)
  const Row = ({ e, tag, col }) => (
    <button className="cd pr" onClick={() => ui.openEntry(e)}>
      <div className="ci" style={{ background: col + '22', color: col }}><Icon name="lock" /></div>
      <div className="t"><b><span className="ell">{e.title}</span></b><small>{e.username}</small></div>
      <span className="ch" style={{ background: col + '22', color: col, marginRight: 8 }}>{tag}</span>
    </button>
  )
  const Group = ({ title, ids, tag, col }) => ids.length ? <><div className="sec">{title}<em>{ids.length}</em></div>{by(ids).map((e) => <Row key={e.id} e={e} tag={tag} col={col} />)}</> : null
  const clean = !health.weak.length && !health.reused.length && !health.old.length
  return (
    <>
      <Header title="Security health" onBack={onBack} />
      <div className="hero" style={{ cursor: 'default' }}>
        <Dial size={96} score={health.score} />
        <div><h3>{health.score} out of 100</h3><p>Checked on this device only.<br />Passwords never leave it.</p></div>
      </div>
      <Group title="Weak passwords" ids={health.weak} tag="Weak" col="#E0795F" />
      <Group title="Reused" ids={health.reused} tag="Reused" col="#D9A441" />
      <Group title="Not changed for 6 months" ids={health.old} tag="Old" col="#6A678F" />
      {clean ? <Empty icon="shield" title="All clear">No weak, reused or old passwords.</Empty>
        : <p className="dt" style={{ padding: '10px 22px', lineHeight: 1.5 }}>Tap an entry, use the dice to make a stronger password, then change it on the website too.</p>}
    </>
  )
}
