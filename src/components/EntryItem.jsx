/**
 * EntryItem — one row in a list (Microsoft To Do task-row look).
 * The round checkbox is replaced by: ⭐ star (notes, toggles favourite) or 🔒 lock badge (passwords).
 * Passwords show •••••••• by default; 👁 decrypts temporarily (auto-hides after 10s),
 * 📋 decrypts straight to the clipboard without ever rendering the value.
 */
import { memo, useEffect, useRef, useState } from 'react'
import { useVault } from '../context/VaultContext'
import { useClipboard } from '../hooks/useClipboard'
import { useToast } from '../context/ToastContext'
import { Icon } from './Icons'
import { ColoredSecret } from './ui'

const PEEK_MS = 10_000

function EntryItem({ entry, onOpen }) {
  const { revealSecret, toggleFavorite } = useVault()
  const copy = useClipboard()
  const toast = useToast()
  const [peek, setPeek] = useState(null) // plaintext only while peeking
  const timer = useRef()
  const isPw = entry.type === 'password'

  useEffect(() => () => clearTimeout(timer.current), [])
  // Re-hide when the entry changes (e.g. edited elsewhere).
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
  const onCopy = async () => {
    try { await copy(await revealSecret(entry.id), 'Password copied') } catch { toast('Could not decrypt entry', 'error') }
  }
  const onFav = async () => {
    try { await toggleFavorite(entry.id) } catch { toast('Could not update entry', 'error') }
  }

  const preview = isPw ? null : entry.content.split('\n').find((l) => l.trim()) || 'Empty note'

  return (
    <li className="group animate-rise">
      <div role="button" tabIndex={0} onClick={() => onOpen(entry)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onOpen(entry))}
        className="flex min-h-[56px] cursor-pointer items-center gap-3 rounded-lg bg-white px-3 py-2.5 shadow-fluent transition hover:bg-[#F5F5F5] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0078D4] dark:bg-[#2D2C2B] dark:hover:bg-[#353433]">
        {/* Left slot (To Do's round checkbox) */}
        {isPw ? (
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#038387] to-[#00B294] text-white shadow-sm" title="Password">
            <Icon name="lock" className="h-4 w-4" strokeWidth={2} />
          </span>
        ) : (
          <button onClick={stop(onFav)} aria-label={entry.favorite ? 'Remove from favourites' : 'Add to favourites'} aria-pressed={entry.favorite}
            className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 transition hover:scale-110 ${entry.favorite ? 'border-[#FFB900] bg-[#FFB900] text-white' : 'border-[#E8730C]/60 text-[#E8730C] dark:border-[#FF9F5A]/60 dark:text-[#FF9F5A]'}`}>
            <Icon name="star" filled={entry.favorite} className="h-4 w-4" />
          </button>
        )}

        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] text-[#323130] dark:text-white">{entry.title || 'Untitled'}</p>
          <p className="mt-0.5 flex min-w-0 items-center gap-1.5 truncate text-xs text-[#605E5C] dark:text-[#A19F9D]">
            {isPw ? (
              <>
                {entry.username && <><Icon name="user" className="h-3 w-3 shrink-0" /><span className="truncate">{entry.username}</span><span aria-hidden>·</span></>}
                {peek !== null ? <span className="truncate text-[13px]"><ColoredSecret value={peek} /></span> : <span className="select-none tracking-[0.2em]" aria-label="hidden password">••••••••</span>}
              </>
            ) : (
              <>
                <span className="font-semibold text-[#CA5010] dark:text-[#FF9F5A]">Note</span><span aria-hidden>·</span><span className="truncate">{preview}</span>
              </>
            )}
          </p>
        </div>

        {isPw && (
          <div className="-mr-1 flex shrink-0 items-center">
            <button onClick={stop(onPeek)} className="rounded-md p-1.5 text-[#038387] sm:p-2 hover:bg-[#E0F5F3] dark:text-[#2ED3C4] dark:hover:bg-white/10" aria-label={peek !== null ? 'Hide password' : 'Show password'} title={peek !== null ? 'Hide' : 'Peek'}>
              <Icon name={peek !== null ? 'eyeOff' : 'eye'} />
            </button>
            <button onClick={stop(onCopy)} className="rounded-md p-1.5 text-[#0078D4] sm:p-2 hover:bg-[#DEECF9] dark:text-[#4BA0E8] dark:hover:bg-white/10" aria-label="Copy password" title="Copy">
              <Icon name="copy" />
            </button>
            <button onClick={stop(onFav)} className={`rounded-md p-1.5 hover:bg-[#FFF4CE] sm:p-2 dark:hover:bg-white/10 ${entry.favorite ? 'text-[#FFB900]' : 'text-[#A19F9D]'}`} aria-label={entry.favorite ? 'Remove from favourites' : 'Add to favourites'} aria-pressed={entry.favorite}>
              <Icon name="star" filled={entry.favorite} />
            </button>
          </div>
        )}
      </div>
    </li>
  )
}

export default memo(EntryItem)
