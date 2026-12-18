/**
 * EntryPanel — create / edit an entry (desktop: right-hand card like To Do's task details; phone: bottom sheet).
 * Fields: title ⭐ · (username/password) · tasks (sub-items, each with 👁 copy ⭐) · due date · attachments · note.
 * Everything except the metadata needed for lists is encrypted; attachments are ZIP-compressed first.
 */
import { useEffect, useRef, useState } from 'react'
import { useVault } from '../context/VaultContext'
import { useToast } from '../context/ToastContext'
import { useClipboard } from '../hooks/useClipboard'
import { usePrefs } from '../context/PrefsContext'
import { generatePassword } from '../services/EncryptionService'
import { MAX_FILE_BYTES, MAX_TOTAL_BYTES, fmtBytes } from '../services/FileService'
import { SECTIONS, fmtDateTime, listColor, sectionColor } from '../theme'
import { Icon } from './Icons'
import DatePicker, { fmtDue, isOverdue } from './DatePicker'
import { Button, Field, Modal, PasswordField, StrengthMeter, inputCls } from './ui'

const rowCls = 'flex w-full min-h-[48px] items-center gap-3.5 border-t border-[#E8E6E4] px-4 py-2.5 text-left text-[0.9375rem] text-[#605E5C] dark:border-[#2B2A29] dark:text-[#A19F9D]'
const ibtn = 'rounded-md p-1.5 text-[#605E5C] hover:bg-black/5 dark:text-[#C8C6C4] dark:hover:bg-white/10'

export default function EntryPanel({ entry, init = {}, onClose }) {
  const { saveEntry, removeEntry, revealSecret, getFileBlob, settings } = useVault()
  const { dark } = usePrefs()
  const lists = settings.lists || []
  const toast = useToast()
  const copy = useClipboard()
  const fileInput = useRef()
  const isNew = !entry
  const [draft, setDraft] = useState(() => entry ? { ...entry, tasks: entry.tasks || [], files: entry.files || [] } : { title: '', type: init.type || 'note', username: '', content: '', note: '', due: null, tasks: [], files: [], favorite: !!init.favorite, listId: init.listId || null })
  const [adds, setAdds] = useState([]) // new attachments (plain bytes in RAM until Save)
  const [rm, setRm] = useState([]) // attachment ids to delete on Save
  const [newTask, setNewTask] = useState('')
  const [addingTask, setAddingTask] = useState(false)
  const [taskHidden, setTaskHidden] = useState(false)
  const [cal, setCal] = useState(false)
  const [loading, setLoading] = useState(!isNew && entry.type === 'password')
  const [busy, setBusy] = useState(false)
  const [confirmDel, setConfirmDel] = useState(false)
  const set = (k) => (v) => setDraft((d) => ({ ...d, [k]: v }))
  const isPw = draft.type === 'password'
  const accent = (() => { const l = lists.find((x) => x.id === draft.listId); return l ? listColor(l.color, dark) : sectionColor(isPw ? 'passwords' : 'notes', dark) })()
  const btn = isPw ? SECTIONS.passwords.btn : SECTIONS.notes.btn

  // Decrypt the password value only for the editing session; cleared from state on unmount.
  useEffect(() => {
    if (isNew || entry.type !== 'password') return
    let live = true
    revealSecret(entry.id).then((v) => live && setDraft((d) => ({ ...d, content: v }))).catch(() => toast('Could not decrypt entry', 'error')).finally(() => live && setLoading(false))
    return () => { live = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const k = (e) => e.key === 'Escape' && !confirmDel && !cal && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose, confirmDel, cal])

  const save = async (e) => {
    e?.preventDefault()
    if (!draft.title.trim()) return toast('Please add a title', 'error')
    if (isPw && !draft.content) return toast('Password cannot be empty', 'error')
    setBusy(true)
    try {
      await saveEntry(draft, { addFiles: adds.filter((a) => draft.files.some((f) => f.id === a.id)), removeFileIds: rm })
      toast(isNew ? 'Saved & encrypted' : 'Changes saved', 'success')
      onClose()
    } catch (ex) {
      toast(ex.message || 'Could not save', 'error')
    } finally { setBusy(false) }
  }

  const del = async () => { await removeEntry(entry.id); toast('Entry deleted', 'info'); onClose() }

  // ---- tasks (sub-items)
  const setTask = (id, patch) => setDraft((d) => ({ ...d, tasks: d.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) }))
  const addTask = () => {
    const text = newTask.trim()
    if (!text) return setAddingTask(false)
    setDraft((d) => ({ ...d, tasks: [...d.tasks, { id: crypto.randomUUID(), text, done: false, fav: false, hidden: taskHidden }] }))
    setNewTask('')
  }

  // ---- attachments
  const used = draft.files.reduce((n, f) => n + f.size, 0)
  const onPick = async (e) => {
    const picked = [...e.target.files]; e.target.value = ''
    for (const f of picked) {
      if (f.size > MAX_FILE_BYTES) { toast(`“${f.name}” is larger than ${fmtBytes(MAX_FILE_BYTES)}`, 'error'); continue }
      if (used + f.size > MAX_TOTAL_BYTES) { toast(`Attachments are limited to ${fmtBytes(MAX_TOTAL_BYTES)} in total`, 'error'); break }
      const id = crypto.randomUUID()
      const bytes = new Uint8Array(await f.arrayBuffer())
      setAdds((a) => [...a, { id, name: f.name, mime: f.type, size: f.size, bytes }])
      setDraft((d) => ({ ...d, files: [...d.files, { id, name: f.name, mime: f.type, size: f.size }] }))
    }
  }
  const dropFile = (f) => {
    setDraft((d) => ({ ...d, files: d.files.filter((x) => x.id !== f.id) }))
    if (adds.some((a) => a.id === f.id)) setAdds((a) => a.filter((x) => x.id !== f.id)); else setRm((r) => [...r, f.id])
  }
  const openFile = async (f) => {
    try {
      const pending = adds.find((a) => a.id === f.id)
      const blob = pending ? new Blob([pending.bytes], { type: f.mime }) : await getFileBlob(f.id, f.mime)
      const url = URL.createObjectURL(blob)
      const a = Object.assign(document.createElement('a'), { href: url, download: f.name })
      document.body.appendChild(a); a.click(); a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
    } catch { toast('Could not open file', 'error') }
  }

  const noteKey = isPw ? 'note' : 'content'

  return (
    <div className="fixed inset-0 z-40 flex items-end bg-black/30 md:items-stretch md:justify-end md:bg-black/20 md:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form onSubmit={save} role="dialog" aria-modal="true" aria-label={isNew ? 'New entry' : 'Edit entry'}
        className="relative flex max-h-[92dvh] w-full animate-sheet flex-col overflow-hidden rounded-t-[22px] bg-white text-[#201F1E] shadow-fluent3 dark:bg-[#1C1C1E] dark:text-white md:max-h-none md:w-[400px] md:animate-slidein md:rounded-[18px]">
        <span className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-[#C8C6C4] md:hidden" aria-hidden />

        <div className="flex-1 overflow-y-auto">
          {/* Title row */}
          <div className="flex items-center gap-3 px-4 pb-2 pt-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border-2" style={{ borderColor: accent, color: accent }}><Icon name={isPw ? 'lock' : 'note'} className="h-5 w-5" strokeWidth={2} /></span>
            <input value={draft.title} onChange={(e) => set('title')(e.target.value)} placeholder={isPw ? 'e.g. Gmail account' : 'Note title'} aria-label="Title" autoFocus={isNew} maxLength={200}
              className="min-w-0 flex-1 bg-transparent font-mono text-lg font-bold outline-none placeholder:font-normal placeholder:text-[#A19F9D]" />
            <button type="button" onClick={() => set('favorite')(!draft.favorite)} aria-pressed={draft.favorite} aria-label="Favourite" className={`rounded-md p-1.5 ${draft.favorite ? 'text-[#FFB900]' : 'text-[#A19F9D]'} hover:bg-black/5 dark:hover:bg-white/10`}>
              <Icon name="star" filled={draft.favorite} className="h-6 w-6" />
            </button>
            <button type="button" onClick={onClose} aria-label="Close" className={`${ibtn} -mr-1`}><Icon name="close" /></button>
          </div>

          {(isNew || lists.length > 0) && (
            <div className="space-y-3 px-4 pb-3">
              {isNew && (
                <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#F3F2F1] p-1 dark:bg-[#2B2A29]" role="radiogroup" aria-label="Type">
                  {[['note', 'Note', 'note', SECTIONS.notes], ['password', 'Password', 'lock', SECTIONS.passwords]].map(([t, label, ic, sec]) => (
                    <button key={t} type="button" role="radio" aria-checked={draft.type === t} onClick={() => set('type')(t)}
                      className={`flex items-center justify-center gap-2 rounded-md py-1.5 text-sm font-bold transition ${draft.type === t ? `${sec.grad} text-white shadow-sm` : 'text-[#605E5C] dark:text-[#C8C6C4]'}`}>
                      <Icon name={ic} className="h-4 w-4" />{label}
                    </button>
                  ))}
                </div>
              )}
              {lists.length > 0 && (
                <Field label="List">
                  <select className={inputCls} value={draft.listId || ''} onChange={(e) => set('listId')(e.target.value || null)}>
                    <option value="">No list</option>
                    {lists.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                  </select>
                </Field>
              )}
            </div>
          )}

          {isPw && (
            <div className="space-y-3 px-4 pb-3">
              <Field label="Username / email">
                <input className={`${inputCls} font-mono font-normal`} value={draft.username} onChange={(e) => set('username')(e.target.value)} placeholder="name@example.com" autoCapitalize="off" autoCorrect="off" spellCheck={false} autoComplete="off" maxLength={300} />
              </Field>
              <Field label="Password">
                <PasswordField value={draft.content} onChange={set('content')} placeholder={loading ? 'Decrypting…' : '••••••••'} mono disabled={loading} autoComplete="new-password"
                  extra={<>
                    <button type="button" onClick={() => set('content')(generatePassword(20))} title="Generate strong password" aria-label="Generate strong password" className="rounded p-2 text-[#3E9E9B] hover:bg-black/5 dark:text-[#6FC9C5] dark:hover:bg-white/10"><Icon name="dice" className="h-[18px] w-[18px]" /></button>
                    <button type="button" onClick={() => draft.content && copy(draft.content, 'Password copied')} title="Copy" aria-label="Copy password" className="hidden rounded p-2 text-[#6C86D6] hover:bg-black/5 dark:text-[#8FA2F0] dark:hover:bg-white/10 sm:block"><Icon name="copy" className="h-[18px] w-[18px]" /></button>
                  </>} className="!pr-32 sm:!pr-[8.5rem]" />
                <StrengthMeter password={draft.content} />
              </Field>
            </div>
          )}

          {/* Tasks (sub-items): each has 👁 view, copy and ⭐ favourite */}
          <div className="border-t border-[#E8E6E4] dark:border-[#2B2A29]">
            {draft.tasks.map((t) => (
              <div key={t.id} className="flex items-center gap-2.5 py-1.5 pl-4 pr-2" data-task>
                <button type="button" onClick={() => setTask(t.id, { done: !t.done })} aria-label={t.done ? 'Mark as not done' : 'Mark as done'} aria-pressed={t.done} className="shrink-0" style={{ color: t.done ? accent : '#A19F9D' }}>
                  <Icon name={t.done ? 'checkCircle' : 'circle'} className="h-6 w-6" />
                </button>
                <span className={`min-w-0 flex-1 break-words font-mono text-[0.8125rem] font-normal ${t.done ? 'line-through opacity-60' : ''}`}>
                  {t.hidden ? <span className="select-none tracking-[0.2em]" aria-label="hidden task">••••••••</span> : t.text}
                </span>
                <button type="button" onClick={() => setTask(t.id, { hidden: !t.hidden })} aria-label={t.hidden ? 'Show task' : 'Hide task'} title={t.hidden ? 'View' : 'Hide'} className={ibtn}><Icon name={t.hidden ? 'eye' : 'eyeOff'} className="h-[18px] w-[18px]" /></button>
                <button type="button" onClick={() => copy(t.text, 'Copied')} aria-label="Copy task" title="Copy" className={ibtn}><Icon name="copy" className="h-[18px] w-[18px]" /></button>
                <button type="button" onClick={() => setTask(t.id, { fav: !t.fav })} aria-label={t.fav ? 'Unfavourite task' : 'Favourite task'} aria-pressed={t.fav} className={`rounded-md p-1.5 hover:bg-black/5 dark:hover:bg-white/10 ${t.fav ? 'text-[#FFB900]' : 'text-[#A19F9D]'}`}><Icon name="star" filled={t.fav} className="h-[18px] w-[18px]" /></button>
                <button type="button" onClick={() => setDraft((d) => ({ ...d, tasks: d.tasks.filter((x) => x.id !== t.id) }))} aria-label="Delete task" title="Delete" className={`${ibtn} text-[#A19F9D]`}><Icon name="close" className="h-4 w-4" /></button>
              </div>
            ))}
            {addingTask ? (
              <div className="flex items-center gap-2 px-4 py-2">
                <Icon name="plus" className="h-5 w-5 shrink-0" style={{ color: accent }} />
                <input autoFocus value={newTask} onChange={(e) => setNewTask(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTask() } else if (e.key === 'Escape') { e.stopPropagation(); setAddingTask(false) } }}
                  placeholder="Task" aria-label="New task" maxLength={500} className="min-w-0 flex-1 bg-transparent font-mono text-[0.8125rem] font-normal outline-none placeholder:text-[#A19F9D]" />
                <button type="button" onClick={() => setTaskHidden(!taskHidden)} aria-pressed={taskHidden} aria-label="Hide this task" title={taskHidden ? 'Will be hidden' : 'Visible'} className={ibtn}><Icon name={taskHidden ? 'eyeOff' : 'eye'} className="h-[18px] w-[18px]" /></button>
                <button type="button" onClick={addTask} className="rounded-md px-2.5 py-1.5 text-sm" style={{ color: accent }}>Add</button>
              </div>
            ) : (
              <button type="button" onClick={() => { setTaskHidden(isPw); setAddingTask(true) }} className={`${rowCls} border-t-0 !px-4`} style={{ color: accent }}><Icon name="plus" className="h-[22px] w-[22px] shrink-0" />Add task</button>
            )}
          </div>

          {/* Due date */}
          <button type="button" onClick={() => setCal((v) => !v)} aria-expanded={cal} className={rowCls}>
            <Icon name="calendar" className="h-[22px] w-[22px] shrink-0" />
            <span className={draft.due ? (isOverdue(draft.due) ? 'text-[#C50F1F] dark:text-[#FF99A4]' : 'text-[#201F1E] dark:text-white') : ''}>{draft.due ? `Due ${fmtDue(draft.due, true)}` : 'Add Due Date'}</span>
            {draft.due && <span role="button" tabIndex={0} aria-label="Remove due date" onClick={(e) => { e.stopPropagation(); set('due')(null); setCal(false) }} className="ml-auto rounded-full p-1 hover:bg-black/5 dark:hover:bg-white/10"><Icon name="close" className="h-4 w-4" /></span>}
          </button>
          {cal && <DatePicker value={draft.due} onSet={set('due')} onClear={() => set('due')(null)} onClose={() => setCal(false)} />}

          {/* Attachments */}
          <input ref={fileInput} type="file" multiple hidden onChange={onPick} aria-label="Choose files" />
          <button type="button" onClick={() => fileInput.current?.click()} className={rowCls}><Icon name="clip" className="h-[22px] w-[22px] shrink-0" />Add File</button>
          {draft.files.map((f) => (
            <div key={f.id} className="flex items-center gap-3 px-4 py-2 text-sm" data-file>
              <Icon name="file" className="h-[22px] w-[22px] shrink-0 text-[#605E5C] dark:text-[#A19F9D]" />
              <button type="button" onClick={() => openFile(f)} aria-label={`Download ${f.name}`} className="min-w-0 flex-1 text-left">
                <span className="block break-all">{f.name}</span>
                <span className="block text-xs font-normal text-[#605E5C] dark:text-[#A19F9D]">{fmtBytes(f.size)} · zipped &amp; encrypted</span>
              </button>
              <button type="button" onClick={() => dropFile(f)} aria-label={`Remove ${f.name}`} className={ibtn}><Icon name="close" className="h-[18px] w-[18px]" /></button>
            </div>
          ))}
          {draft.files.length > 0 && <p className="px-4 pb-2 text-xs font-normal text-[#605E5C] dark:text-[#A19F9D]">Attachments are included in your Google Sheet backups. {fmtBytes(used)} of {fmtBytes(MAX_TOTAL_BYTES)} used.</p>}

          {/* Note */}
          <div className="border-t border-[#E8E6E4] px-4 py-3 dark:border-[#2B2A29]">
            <textarea value={draft[noteKey] || ''} onChange={(e) => set(noteKey)(e.target.value)} rows={isPw ? 4 : 9} aria-label="Note" placeholder={isPw ? 'Add Note' : 'Write something private…'} maxLength={100_000}
              className="w-full resize-y bg-transparent font-mono text-[0.8125rem] font-normal leading-relaxed outline-none placeholder:text-[#A19F9D]" />
          </div>
          <p className="flex items-center gap-1.5 px-4 pb-3 text-xs font-normal text-[#605E5C] dark:text-[#A19F9D]"><Icon name="shield" className="h-3.5 w-3.5 text-[#3E9E9B]" />Encrypted with AES-256-GCM before it is saved.</p>
        </div>

        <div className="flex shrink-0 items-center gap-2 border-t border-[#E8E6E4] px-4 py-3 pb-[max(.75rem,env(safe-area-inset-bottom))] dark:border-[#2B2A29]">
          {!isNew && (
            <button type="button" onClick={() => setConfirmDel(true)} aria-label="Delete entry" className="rounded-md p-2 text-[#C50F1F] hover:bg-black/5 dark:text-[#FF99A4] dark:hover:bg-white/10"><Icon name="trash" /></button>
          )}
          <span className="min-w-0 flex-1 truncate text-xs font-normal text-[#605E5C] dark:text-[#A19F9D]">{isNew ? 'New entry' : `Created ${fmtDateTime(entry.createdAt)}`}</span>
          <Button variant="secondary" type="button" onClick={onClose}>Cancel</Button>
          <Button type="submit" busy={busy} color={btn} disabled={loading}>Save</Button>
        </div>
      </form>

      <Modal open={confirmDel} onClose={() => setConfirmDel(false)} title="Delete this entry?" icon="trash" iconCls="bg-[#FDE7E9] text-[#C50F1F]">
        <p className="text-sm text-[#605E5C] dark:text-[#C8C6C4]">“{entry?.title}” and its attachments will be permanently deleted from this device. Older Google Sheet backups still contain it.</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirmDel(false)}>Cancel</Button>
          <Button variant="danger" onClick={del}>Delete</Button>
        </div>
      </Modal>
    </div>
  )
}
