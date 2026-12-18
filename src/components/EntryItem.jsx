/**
 * EntryItem — one row: a solid, rounded card (white / dark grey). The left circle + list chip carry the list colour
 * (no list → the type colour). Passwords: 👁 peek · 📋 copy · ⭐ favourite. Notes: ⭐ only.
 * Title = mono BOLD, details = mono regular. Passwords show •••••••• ; 👁 peeks (auto-hides in 10s), 📋 copies.
 */
import { memo, useEffect, useRef, useState } from 'react'
import { useVault } from '../context/VaultContext'
import { useClipboard } from '../hooks/useClipboard'
import { useToast } from '../context/ToastContext'
import { usePrefs } from '../context/PrefsContext'
import { listColor, sectionColor } from '../theme'
import { Icon } from './Icons'
import { fmtDue, isOverdue } from './DatePicker'
import { ColoredSecret } from './ui'

const PEEK_MS = 10_000

function EntryItem({ entry, onOpen }) {
  const { revealSecret, toggleFavorite, settings } = useVault()
  const { dark } = usePrefs()
  const copy = useClipboard()
  const toast = useToast()
  const [peek, setPeek] = useState(null) // plaintext only while peeking
  const timer = useRef()
  const isPw = entry.type === 'password'
  const list = (settings.lists || []).find((l) => l.id === entry.listId)
  const base = list ? listColor(list.color, dark) : sectionColor(isPw ? 'passwords' : 'notes', dark)

  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => { setPeek(null) }, [entry.updatedAt])

  const stop = (fn) => (e) => { e.stopPropagation(); fn() }
  const onPeek = async () => {
    if (peek !== null) return setPeek(null)
    try {
      setPeek(await revealSecret(entry.id))
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setPeek(null), PEEK_MS)
    } catch { toast('Could not decrypt entry', 'error') }
  }
  const onCopy = async () => { try { await copy(await revealSecret(entry.id), 'Password copied') } catch { toast('Could not decrypt entry', 'error') } }
  const onFav = async () => { try { await toggleFavorite(entry.id) } catch { toast('Could not update entry', 'error') } }

  const preview = isPw ? null : entry.content.split('\n').find((l) => l.trim()) || 'Empty note'

  return (
    <li className="animate-rise">
      <div role="button" tabIndex={0} onClick={() => onOpen(entry)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onOpen(entry))}
        className="flex min-h-[60px] cursor-pointer items-center gap-3 rounded-[18px] bg-white px-3.5 py-2 text-[#201F1E] shadow-[0_1px_0_rgba(0,0,0,.08)] transition hover:brightness-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0078D4] dark:bg-[#1C1C1E] dark:text-white dark:shadow-none dark:hover:brightness-125">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border-2" style={{ borderColor: base, color: base }} title={isPw ? 'Password' : 'Note'}>
          <Icon name={isPw ? 'lock' : 'note'} className="h-[18px] w-[18px]" strokeWidth={2} />
        </span>

        <div className="min-w-0 flex-1">
          <p className="flex min-w-0 flex-wrap items-center gap-x-2 font-mono text-sm font-bold">
            <span className="min-w-0 break-words">{entry.title || 'Untitled'}</span>
            {list && <span className="shrink-0 rounded border px-1.5 py-px font-sans text-[0.625rem] font-bold" style={{ borderColor: base, color: base }}>{list.name}</span>}
            {entry.due && <span className={`inline-flex shrink-0 items-center gap-1 font-sans text-[0.625rem] ${isOverdue(entry.due) ? 'text-[#C50F1F] dark:text-[#FF99A4]' : 'text-[#605E5C] dark:text-[#A19F9D]'}`}><Icon name="calendar" className="h-3 w-3" />{fmtDue(entry.due)}</span>}
          </p>
          <p className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-1.5 font-mono text-xs font-normal text-[#605E5C] dark:text-[#A19F9D]">
            {isPw ? (
              <>
                {entry.username && <><Icon name="user" className="h-3 w-3 shrink-0" /><span className="break-all">{entry.username}</span><span aria-hidden>·</span></>}
                {peek !== null ? <span className="break-all text-[0.8125rem]"><ColoredSecret value={peek} /></span> : <span className="select-none tracking-[0.2em]" aria-label="hidden password">••••••••</span>}
              </>
            ) : (
              <span className="max-w-full truncate">{preview}</span>
            )}
          </p>
        </div>

        <div className="-mr-1 flex shrink-0 items-center">
          {isPw && (
            <>
              <button onClick={stop(onPeek)} className="rounded-md p-1.5 text-[#605E5C] hover:bg-black/5 dark:text-[#C8C6C4] dark:hover:bg-white/10 sm:p-2" aria-label={peek !== null ? 'Hide password' : 'Show password'} title={peek !== null ? 'Hide' : 'Peek'}>
                <Icon name={peek !== null ? 'eyeOff' : 'eye'} />
              </button>
              <button onClick={stop(onCopy)} className="rounded-md p-1.5 text-[#605E5C] hover:bg-black/5 dark:text-[#C8C6C4] dark:hover:bg-white/10 sm:p-2" aria-label="Copy password" title="Copy"><Icon name="copy" /></button>
            </>
          )}
          <button onClick={stop(onFav)} className={`rounded-md p-1.5 hover:bg-black/5 dark:hover:bg-white/10 sm:p-2 ${entry.favorite ? 'text-[#FFB900]' : 'text-[#A19F9D]'}`} aria-label={entry.favorite ? 'Remove from favourites' : 'Add to favourites'} aria-pressed={entry.favorite}>
            <Icon name="star" filled={entry.favorite} />
          </button>
        </div>
      </div>
    </li>
  )
}

export default memo(EntryItem)
