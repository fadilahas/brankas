import { useEffect, useRef, useState } from 'react'
import { useVault } from '../context/VaultContext'
import { useClipboard } from '../hooks/useClipboard'
import { entryColor, fmtDue, todayISO } from '../theme'
import { Icon } from './Icons'

/** One entry row. Passwords: eye / copy / star. Notes: star only. The password is decrypted only while revealed or copied. */
export default function EntryCard({ e, i = 0, anim = true, onOpen }) {
  const { settings, revealSecret, toggleFavorite } = useVault()
  const copy = useClipboard()
  const [shown, setShown] = useState(null)
  const timer = useRef()
  useEffect(() => () => clearTimeout(timer.current), [])
  const isPw = e.type === 'password'
  const list = (settings.lists || []).find((l) => l.id === e.listId)
  const c = entryColor(e, settings.lists)
  const od = e.due && e.due < todayISO()

  const stop = (fn) => (ev) => { ev.stopPropagation(); fn() }
  const eye = async () => {
    if (shown !== null) { setShown(null); return }
    setShown(await revealSecret(e.id))
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setShown(null), 10_000)
  }
  const sub = isPw ? `${e.username || ''} / ${shown !== null ? shown : '••••••••'}` : (e.content || '').split('\n')[0]
  return (
    <div className={`cd pr ${anim ? 'in' : ''}`} style={anim ? { animationDelay: `${Math.min(i, 8) * 35}ms` } : undefined} role="button" tabIndex={0}
      onClick={() => onOpen(e)} onKeyDown={(ev) => { if (ev.target === ev.currentTarget && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); onOpen(e) } }}
      aria-label={`${e.title}${isPw ? ', password' : ', note'}`}>
      <div className="ci" style={{ background: c + '22', color: c }}><Icon name={isPw ? 'lock' : 'note'} /></div>
      <div className="t">
        <b><span className="ell">{e.title}</span>
          {list && <span className="ch">{list.name}</span>}
          {e.due && <span className={`due ${od ? 'od' : ''}`}><Icon name="cal" className="mini" />{fmtDue(e.due)}</span>}
        </b>
        <small>{sub}</small>
      </div>
      <div className="act">
        {isPw && <button type="button" onClick={stop(eye)} aria-label={shown !== null ? 'Hide password' : 'Show password'}><Icon name={shown !== null ? 'eyeoff' : 'eye'} /></button>}
        {isPw && <button type="button" onClick={stop(async () => copy(await revealSecret(e.id), 'Password copied'))} aria-label="Copy password"><Icon name="copy" /></button>}
        <button type="button" className={e.favorite ? 'on' : ''} onClick={stop(() => toggleFavorite(e.id))} aria-pressed={!!e.favorite} aria-label={e.favorite ? 'Remove from favourites' : 'Add to favourites'}><Icon name="star" /></button>
      </div>
    </div>
  )
}
