/**
 * EntryItem — one row. Transparent card with a colourful outline = its list colour
 * (no list → the type colour), tinted by the Transparency setting.
 * Title = mono BOLD, details = mono regular. Passwords show •••••••• ; 👁 peeks (auto-hides in 10s), 📋 copies.
 */
import { memo, useEffect, useRef, useState } from 'react'
import { useVault } from '../context/VaultContext'
import { useClipboard } from '../hooks/useClipboard'
import { useToast } from '../context/ToastContext'
import { usePrefs } from '../context/PrefsContext'
import { listColor, rowTint, sectionColor } from '../theme'
import { Icon } from './Icons'
import { ColoredSecret } from './ui'

const PEEK_MS = 10_000

function EntryItem({ entry, onOpen }) {
  const { revealSecret, toggleFavorite, settings } = useVault()
  const { dark, alpha } = usePrefs()
  const copy = useClipboard()
  const toast = useToast()
  const [peek, setPeek] = useState(null) // plaintext only while peeking
  const timer = useRef()
  const isPw = entry.type === 'password'
  const list = (settings.lists || []).find((l) => l.id === entry.listId)
  const base = list ? listColor(list.color, dark) : sectionColor(isPw ? 'passwords' : 'notes', dark)
  const leftC = !isPw && entry.favorite ? '#FFB900' : base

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
        style={{ borderColor: base, background: rowTint(base, alpha) }}
        className="flex min-h-[56px] cursor-pointer items-center gap-3 rounded-lg border-[1.5px] px-3 py-2 text-[#201F1E] transition hover:brightness-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0078D4] dark:text-white dark:hover:brightness-125">
        {isPw ? (
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border-2" style={{ borderColor: leftC, color: leftC }} title="Password"><Icon name="lock" className="h-4 w-4" strokeWidth={2} /></span>
        ) : (
          <button onClick={stop(onFav)} aria-label={entry.favorite ? 'Remove from favourites' : 'Add to favourites'} aria-pressed={entry.favorite}
            style={{ borderColor: leftC, color: leftC }} className="grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 transition hover:scale-110">
            <Icon name="star" filled={entry.favorite} className="h-4 w-4" />
          </button>
        )}

        <div className="min-w-0 flex-1">
          <p className="flex min-w-0 items-center gap-2 font-mono text-sm font-bold">
            <span className="truncate">{entry.title || 'Untitled'}</span>
            {list && <span className="shrink-0 rounded border px-1.5 py-px font-sans text-[0.625rem] font-bold" style={{ borderColor: base, color: base }}>{list.name}</span>}
          </p>
          <p className="mt-0.5 flex min-w-0 items-center gap-1.5 truncate font-mono text-xs font-normal text-[#605E5C] dark:text-[#A19F9D]">
            {isPw ? (
              <>
                {entry.username && <><Icon name="user" className="h-3 w-3 shrink-0" /><span className="truncate">{entry.username}</span><span aria-hidden>·</span></>}
                {peek !== null ? <span className="truncate text-[0.8125rem]"><ColoredSecret value={peek} /></span> : <span className="select-none tracking-[0.2em]" aria-label="hidden password">••••••••</span>}
              </>
            ) : (
              <><span style={{ color: base }}>Note</span><span aria-hidden>·</span><span className="truncate">{preview}</span></>
            )}
          </p>
        </div>

        {isPw && (
          <div className="-mr-1 flex shrink-0 items-center">
            <button onClick={stop(onPeek)} className="rounded-md p-1.5 text-[#605E5C] hover:bg-black/5 dark:text-[#C8C6C4] dark:hover:bg-white/10 sm:p-2" aria-label={peek !== null ? 'Hide password' : 'Show password'} title={peek !== null ? 'Hide' : 'Peek'}>
              <Icon name={peek !== null ? 'eyeOff' : 'eye'} />
            </button>
            <button onClick={stop(onCopy)} className="rounded-md p-1.5 text-[#605E5C] hover:bg-black/5 dark:text-[#C8C6C4] dark:hover:bg-white/10 sm:p-2" aria-label="Copy password" title="Copy"><Icon name="copy" /></button>
            <button onClick={stop(onFav)} className={`rounded-md p-1.5 hover:bg-black/5 dark:hover:bg-white/10 sm:p-2 ${entry.favorite ? 'text-[#FFB900]' : 'text-[#A19F9D]'}`} aria-label={entry.favorite ? 'Remove from favourites' : 'Add to favourites'} aria-pressed={entry.favorite}>
              <Icon name="star" filled={entry.favorite} />
            </button>
          </div>
        )}
      </div>
    </li>
  )
}

export default memo(EntryItem)
