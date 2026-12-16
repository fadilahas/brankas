/**
 * EntryPanel — create / edit an entry. Desktop: right-hand detail pane (like To Do's
 * task details). Mobile: bottom sheet. Password values are decrypted only for editing.
 */
import { useEffect, useState } from 'react'
import { useVault } from '../context/VaultContext'
import { useToast } from '../context/ToastContext'
import { useClipboard } from '../hooks/useClipboard'
import { generatePassword } from '../services/EncryptionService'
import { SECTIONS, fmtDateTime, typeSection } from '../theme'
import { Icon } from './Icons'
import { Button, Field, Modal, PasswordField, StrengthMeter, inputCls } from './ui'

export default function EntryPanel({ entry, init = {}, onClose }) {
  const { saveEntry, removeEntry, revealSecret, settings } = useVault()
  const lists = settings.lists || []
  const toast = useToast()
  const copy = useClipboard()
  const isNew = !entry
  const [draft, setDraft] = useState(() => entry ? { ...entry } : { title: '', type: init.type || 'note', username: '', content: '', favorite: !!init.favorite, listId: init.listId || null })
  const [loading, setLoading] = useState(!isNew && entry.type === 'password')
  const [busy, setBusy] = useState(false)
  const [confirmDel, setConfirmDel] = useState(false)
  const set = (k) => (v) => setDraft((d) => ({ ...d, [k]: v }))
  const isPw = draft.type === 'password'
  const s = typeSection(draft.type)

  // Decrypt the password value only for the editing session; cleared from state on unmount.
  useEffect(() => {
    if (isNew || entry.type !== 'password') return
    let live = true
    revealSecret(entry.id).then((v) => live && setDraft((d) => ({ ...d, content: v }))).catch(() => toast('Could not decrypt entry', 'error')).finally(() => live && setLoading(false))
    return () => { live = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const k = (e) => e.key === 'Escape' && !confirmDel && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose, confirmDel])

  const save = async (e) => {
    e?.preventDefault()
    if (!draft.title.trim()) return toast('Please add a title', 'error')
    if (isPw && !draft.content) return toast('Password cannot be empty', 'error')
    setBusy(true)
    try {
      await saveEntry(draft)
      toast(isNew ? 'Saved & encrypted' : 'Changes saved', 'success')
      onClose()
    } catch (ex) {
      toast(ex.message || 'Could not save', 'error')
    } finally { setBusy(false) }
  }

  const del = async () => {
    await removeEntry(entry.id)
    toast('Entry deleted', 'info')
    onClose()
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end bg-black/30 md:items-stretch md:justify-end md:bg-black/10" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form onSubmit={save} role="dialog" aria-modal="true" aria-label={isNew ? 'New entry' : 'Edit entry'}
        className="relative flex max-h-[92dvh] w-full animate-sheet flex-col overflow-hidden rounded-t-2xl bg-white shadow-fluent3 dark:bg-[#121212] md:max-h-none md:w-[400px] md:animate-slidein md:rounded-none">
        {/* coloured accent strip = entry type */}
        <div className={`h-1.5 shrink-0 ${s.grad}`} />
        <div className="grid shrink-0 grid-cols-[1fr_auto_1fr] items-center px-2 pt-1.5">
          <span />
          <span className="h-1 w-10 rounded-full bg-[#C8C6C4] md:invisible" aria-hidden />
          <button type="button" onClick={onClose} aria-label="Close" className="justify-self-end rounded-md p-2 text-[#605E5C] hover:bg-black/5 dark:text-[#C8C6C4] dark:hover:bg-white/10"><Icon name="close" /></button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-4 pb-4">
          {/* Title card */}
          <div className="flex items-center gap-3 rounded-lg bg-white p-3 border border-[#EDEBE9] dark:border-[#2B2A29] dark:bg-[#1B1A19]">
            <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-white ${s.grad}`}><Icon name={isPw ? 'lock' : 'note'} className="h-[18px] w-[18px]" /></span>
            <input value={draft.title} onChange={(e) => set('title')(e.target.value)} placeholder={isPw ? 'e.g. Gmail account' : 'Note title'} aria-label="Title" autoFocus={isNew} maxLength={200}
              className="min-w-0 flex-1 bg-transparent font-mono text-lg font-bold outline-none placeholder:font-normal placeholder:text-[#A19F9D]" />
            <button type="button" onClick={() => set('favorite')(!draft.favorite)} aria-pressed={draft.favorite} aria-label="Favourite" className={`rounded-md p-1.5 ${draft.favorite ? 'text-[#FFB900]' : 'text-[#A19F9D]'} hover:bg-black/5 dark:hover:bg-white/10`}>
              <Icon name="star" filled={draft.favorite} className="h-6 w-6" />
            </button>
          </div>

          {/* Type switch (segmented) */}
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-white p-1 border border-[#EDEBE9] dark:border-[#2B2A29] dark:bg-[#1B1A19]" role="radiogroup" aria-label="Type">
            {[['note', 'Note', 'note', SECTIONS.notes], ['password', 'Password', 'lock', SECTIONS.passwords]].map(([t, label, ic, sec]) => (
              <button key={t} type="button" role="radio" aria-checked={draft.type === t} onClick={() => set('type')(t)}
                className={`flex items-center justify-center gap-2 rounded-md py-2 text-sm font-bold transition ${draft.type === t ? `${sec.grad} text-white shadow-sm` : 'text-[#605E5C] hover:bg-black/5 dark:text-[#C8C6C4] dark:hover:bg-white/10'}`}>
                <Icon name={ic} className="h-4 w-4" />{label}
              </button>
            ))}
          </div>

          <div className="space-y-4 rounded-lg bg-white p-4 border border-[#EDEBE9] dark:border-[#2B2A29] dark:bg-[#1B1A19]">
            {lists.length > 0 && (
              <Field label="List">
                <select className={inputCls} value={draft.listId || ''} onChange={(e) => set('listId')(e.target.value || null)}>
                  <option value="">No list</option>
                  {lists.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </Field>
            )}
            {isPw ? (
              <>
                <Field label="Username / email">
                  <input className={`${inputCls} font-mono font-normal`} value={draft.username} onChange={(e) => set('username')(e.target.value)} placeholder="name@example.com" autoCapitalize="off" autoCorrect="off" spellCheck={false} autoComplete="off" maxLength={300} />
                </Field>
                <Field label="Password">
                  <PasswordField value={draft.content} onChange={set('content')} placeholder={loading ? 'Decrypting…' : '••••••••'} mono disabled={loading} autoComplete="new-password"
                    extra={<>
                      <button type="button" onClick={() => set('content')(generatePassword(20))} title="Generate strong password" aria-label="Generate strong password" className="rounded p-2 text-[#038387] hover:bg-[#E0F5F3] dark:text-[#2ED3C4] dark:hover:bg-white/10"><Icon name="dice" className="h-[18px] w-[18px]" /></button>
                      <button type="button" onClick={() => draft.content && copy(draft.content, 'Password copied')} title="Copy" aria-label="Copy password" className="hidden rounded p-2 text-[#0078D4] hover:bg-[#DEECF9] dark:text-[#4BA0E8] dark:hover:bg-white/10 sm:block"><Icon name="copy" className="h-[18px] w-[18px]" /></button>
                    </>} className="!pr-32 sm:!pr-[8.5rem]" />
                  <StrengthMeter password={draft.content} />
                </Field>
              </>
            ) : (
              <Field label="Note">
                <textarea value={draft.content} onChange={(e) => set('content')(e.target.value)} rows={10} placeholder="Write something private…" className={`${inputCls} min-h-[200px] resize-y font-mono font-normal leading-relaxed`} maxLength={100_000} />
              </Field>
            )}
          </div>
          <p className="flex items-center gap-1.5 px-1 text-xs text-[#605E5C] dark:text-[#A19F9D]"><Icon name="shield" className="h-3.5 w-3.5 text-[#107C10]" />Encrypted with AES-256-GCM before it is saved.</p>
        </div>

        {/* Footer — like To Do's "Created on …" bar */}
        <div className="flex shrink-0 items-center gap-2 border-t border-[#EDEBE9] bg-white px-4 py-3 pb-[max(.75rem,env(safe-area-inset-bottom))] dark:border-[#2B2A29] dark:bg-[#121212]">
          {!isNew && (
            <button type="button" onClick={() => setConfirmDel(true)} aria-label="Delete entry" className="rounded-md p-2 text-[#C50F1F] hover:bg-[#FDE7E9] dark:text-[#FF99A4] dark:hover:bg-white/10"><Icon name="trash" /></button>
          )}
          <span className="min-w-0 flex-1 truncate text-xs text-[#605E5C] dark:text-[#A19F9D]">{isNew ? 'New entry' : `Updated ${fmtDateTime(entry.updatedAt)}`}</span>
          <Button variant="secondary" type="button" onClick={onClose}>Cancel</Button>
          <Button type="submit" busy={busy} color={s.btn} disabled={loading}>Save</Button>
        </div>
      </form>

      <Modal open={confirmDel} onClose={() => setConfirmDel(false)} title="Delete this entry?" icon="trash" iconCls="bg-[#FDE7E9] text-[#C50F1F]">
        <p className="text-sm text-[#605E5C] dark:text-[#C8C6C4]">“{entry?.title}” will be permanently deleted from this device. Older Google Sheet backups still contain it.</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirmDel(false)}>Cancel</Button>
          <Button variant="danger" onClick={del}>Delete</Button>
        </div>
      </Modal>
    </div>
  )
}
