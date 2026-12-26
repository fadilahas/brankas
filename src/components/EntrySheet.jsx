/**
 * EntrySheet — create / edit an entry. Password values are decrypted only for the editing session.
 * Tasks (hide / copy / favourite), due date, encrypted attachments (gzip → AES-GCM), note.
 */
import { useEffect, useRef, useState } from 'react'
import { useVault } from '../context/VaultContext'
import { useToast } from '../context/ToastContext'
import { useClipboard } from '../hooks/useClipboard'
import { generatePassword, passwordStrength } from '../services/EncryptionService'
import { MAX_FILE_BYTES, MAX_TOTAL_BYTES, fmtBytes } from '../services/FileService'
import { entryColor } from '../theme'
import { Icon } from './Icons'
import Sheet, { Confirm } from './Sheet'

const STR = [['Very weak', '#E5484D'], ['Weak', '#E5484D'], ['Fair', '#E08A00'], ['Good', '#D9A441'], ['Strong', '#2DB77B']]

export default function EntrySheet({ entry, init = {}, onClose }) {
  const { saveEntry, removeEntry, revealSecret, getFileBlob, settings } = useVault()
  const lists = settings.lists || []
  const toast = useToast()
  const copy = useClipboard()
  const fileInput = useRef()
  const isNew = !entry
  const [draft, setDraft] = useState(() => entry ? { ...entry, tasks: entry.tasks || [], files: entry.files || [] }
    : { title: init.title || '', type: init.type || 'password', username: init.username || '', content: init.content || '', note: init.note || '', due: null, tasks: [], files: init.attach ? [{ id: init.attach.id, name: init.attach.name, mime: init.attach.mime, size: init.attach.size }] : [], favorite: false, listId: init.listId || null })
  const [adds, setAdds] = useState(() => (init.attach ? [init.attach] : []))
  const [rm, setRm] = useState([])
  const [newTask, setNewTask] = useState('')
  const [show, setShow] = useState(false)
  const [loading, setLoading] = useState(!isNew && entry.type === 'password')
  const [busy, setBusy] = useState(false)
  const [del, setDel] = useState(false)
  const [bad, setBad] = useState(false)
  const set = (k) => (v) => setDraft((d) => ({ ...d, [k]: v }))
  const isPw = draft.type === 'password'
  const c = entryColor(draft, lists)
  const noteKey = isPw ? 'note' : 'content'

  useEffect(() => {
    if (isNew || entry.type !== 'password') return
    let live = true
    revealSecret(entry.id).then((v) => live && setDraft((d) => ({ ...d, content: v }))).catch(() => toast('Could not decrypt this entry', 'error')).finally(() => live && setLoading(false))
    return () => { live = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const save = async (close) => {
    if (!draft.title.trim()) { setBad(true); setTimeout(() => setBad(false), 400); return toast('Add a title first', 'error') }
    if (isPw && !draft.content) return toast('Password cannot be empty', 'error')
    setBusy(true)
    try {
      await saveEntry(draft, { addFiles: adds.filter((a) => draft.files.some((f) => f.id === a.id)), removeFileIds: rm })
      toast(isNew ? 'Saved and encrypted' : 'Changes saved', 'success')
      close()
    } catch (ex) { toast(ex.message || 'Could not save', 'error') } finally { setBusy(false) }
  }

  const setTask = (id, patch) => setDraft((d) => ({ ...d, tasks: d.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) }))
  const addTask = () => {
    const text = newTask.trim()
    if (!text) return
    setDraft((d) => ({ ...d, tasks: [...d.tasks, { id: crypto.randomUUID(), text, done: false, fav: false, hidden: isPw }] }))
    setNewTask('')
  }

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

  const s = passwordStrength(draft.content)
  const mono = { fontFamily: 'JB,monospace' }
  return (
    <Sheet onClose={onClose} entry label={isNew ? 'New entry' : 'Edit entry'} busy={busy}>
      {(close) => (
        <>
          <div className={bad ? 'shake' : ''} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '4px 20px 2px' }}>
            <div className="ci" style={{ background: c + '22', color: c, width: 44, height: 44 }}><Icon name={isPw ? 'lock' : 'note'} /></div>
            <input value={draft.title} onChange={(e) => set('title')(e.target.value)} placeholder={isPw ? 'Title' : 'Note title'} aria-label="Title" maxLength={200} autoFocus={isNew && !init.title}
              style={{ flex: 1, minWidth: 0, background: 'none', border: 0, outline: 0, ...mono, fontWeight: 700, fontSize: '1.0625rem' }} />
            <button type="button" className={`pr starb ${draft.favorite ? 'on' : ''}`} onClick={() => set('favorite')(!draft.favorite)} aria-pressed={draft.favorite} aria-label="Favourite"><Icon name="star" /></button>
          </div>
          {isNew && (
            <div className="grp" style={{ marginTop: 8 }}>
              <div className="seg" style={{ width: 'fit-content' }} role="radiogroup" aria-label="Type">
                {[['password', 'Password'], ['note', 'Note']].map(([t, l]) => <button key={t} type="button" role="radio" aria-checked={draft.type === t} className={draft.type === t ? 'on' : ''} onClick={() => set('type')(t)}>{l}</button>)}
              </div>
            </div>
          )}
          {lists.length > 0 && (
            <div className="fld"><label htmlFor="e-list">List</label>
              <select id="e-list" value={draft.listId || ''} onChange={(e) => set('listId')(e.target.value || null)}><option value="">No list</option>{lists.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
            </div>
          )}
          {isPw && (
            <>
              <div className="fld"><label htmlFor="e-user">Username or email</label>
                <div className="r"><input id="e-user" value={draft.username} onChange={(e) => set('username')(e.target.value)} placeholder="name@example.com" autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
                  <button type="button" onClick={() => draft.username && copy(draft.username, 'Username copied')} aria-label="Copy username"><Icon name="copy" /></button></div></div>
              <div className="fld"><label htmlFor="e-pw">Password</label>
                <div className="r"><input id="e-pw" type={show ? 'text' : 'password'} value={draft.content} onChange={(e) => set('content')(e.target.value)} placeholder={loading ? 'Decrypting…' : 'Password'} disabled={loading} autoComplete="new-password" spellCheck={false} />
                  <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}><Icon name={show ? 'eyeoff' : 'eye'} /></button>
                  <button type="button" onClick={() => { set('content')(generatePassword(20)); setShow(true) }} aria-label="Generate strong password"><Icon name="dice" /></button>
                  <button type="button" onClick={() => draft.content && copy(draft.content, 'Password copied')} aria-label="Copy password"><Icon name="copy" /></button></div>
                <div className="bar"><i style={{ width: draft.content ? s * 25 + 25 + '%' : 0, background: STR[s][1] }} /></div>
                <div style={{ fontSize: '.6875rem', color: 'var(--mut)', marginTop: 4, minHeight: 14 }}>{draft.content ? STR[s][0] : ''}</div>
              </div>
            </>
          )}
          <div className="fld"><label htmlFor="e-note">{isPw ? 'Note' : 'Content'}</label>
            <textarea id="e-note" rows={isPw ? 2 : 5} value={draft[noteKey]} onChange={(e) => set(noteKey)(e.target.value)} placeholder={isPw ? 'Add a note' : 'Write here'} /></div>

          <div className="grp"><div className="gc">
            {draft.tasks.map((t) => (
              <div key={t.id} className="rw" style={{ minHeight: 48 }}>
                <button type="button" className="tchk pr" aria-label={t.done ? 'Mark as not done' : 'Mark as done'} aria-pressed={t.done} onClick={() => setTask(t.id, { done: !t.done })} style={{ borderColor: t.done ? 'var(--ok)' : 'var(--mut)', background: t.done ? 'var(--ok)' : 'none' }}>{t.done && <Icon name="check" />}</button>
                <span className="x" style={{ ...mono, fontSize: '.8125rem', textDecoration: t.done ? 'line-through' : 'none', opacity: t.done ? .6 : 1, wordBreak: 'break-word' }}>{t.hidden ? '••••••••' : t.text}</span>
                <button type="button" className="mb" onClick={() => setTask(t.id, { hidden: !t.hidden })} aria-label={t.hidden ? 'Show task' : 'Hide task'}><Icon name={t.hidden ? 'eye' : 'eyeoff'} /></button>
                <button type="button" className="mb" onClick={() => copy(t.text, 'Copied')} aria-label="Copy task"><Icon name="copy" /></button>
                <button type="button" className={`mb ${t.fav ? 'starb on' : ''}`} onClick={() => setTask(t.id, { fav: !t.fav })} aria-pressed={t.fav} aria-label={t.fav ? 'Unfavourite task' : 'Favourite task'}><Icon name="star" /></button>
                <button type="button" className="mb" onClick={() => setDraft((d) => ({ ...d, tasks: d.tasks.filter((x) => x.id !== t.id) }))} aria-label="Delete task"><Icon name="x" /></button>
              </div>
            ))}
            <div className="rw" style={{ padding: '6px 14px' }}>
              <span className="ti" style={{ color: 'var(--acc)' }}><Icon name="plus" /></span>
              <input value={newTask} onChange={(e) => setNewTask(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTask() } }} placeholder="Add task" aria-label="Add task" maxLength={500} style={{ flex: 1, minWidth: 0, background: 'none', border: 0, outline: 0, ...mono, fontSize: '.8125rem' }} />
              <button type="button" className="pr" onClick={addTask} style={{ color: 'var(--acc)', fontWeight: 800, padding: '8px' }}>Add</button>
            </div>
            <div className="rw">
              <span className="ti" style={{ color: 'var(--mut)' }}><Icon name="cal" /></span>
              <label htmlFor="e-due" className="x"><b style={{ fontWeight: 600 }}>Due date</b></label>
              <input id="e-due" type="date" value={draft.due || ''} onChange={(e) => set('due')(e.target.value || null)} style={{ background: 'none', border: 0, outline: 0, fontSize: '.8125rem', color: 'var(--ink)' }} />
            </div>
            <div className="rw">
              <span className="ti" style={{ color: 'var(--mut)' }}><Icon name="clip" /></span>
              <div className="x"><b style={{ fontWeight: 600 }}>Attach file</b><small>Zipped and encrypted. Up to {fmtBytes(MAX_FILE_BYTES)} each</small></div>
              <input ref={fileInput} type="file" multiple hidden onChange={onPick} aria-label="Choose files" />
              <button type="button" className="pr" onClick={() => fileInput.current?.click()} style={{ color: 'var(--acc)', fontWeight: 800, padding: 8 }}>Add</button>
            </div>
            {draft.files.map((f) => (
              <div key={f.id} className="fileRow">
                <Icon name="clip" className="" style={{ width: 16, flex: 'none', color: 'var(--mut)' }} />
                <button type="button" onClick={() => openFile(f)} className="ell" style={{ flex: 1, textAlign: 'left', fontWeight: 600 }}>{f.name}</button>
                <span style={{ color: 'var(--mut)', fontSize: '.6875rem' }}>{fmtBytes(f.size)}</span>
                <button type="button" className="mb" onClick={() => dropFile(f)} aria-label={`Remove ${f.name}`}><Icon name="x" /></button>
              </div>
            ))}
          </div></div>

          <div className="row2">
            {!isNew && <button type="button" className="btn d pr" style={{ flex: .5 }} onClick={() => setDel(true)} aria-label="Delete entry"><Icon name="trash" style={{ margin: 'auto' }} /></button>}
            <button type="button" className="btn s pr" onClick={close}>Cancel</button>
            <button type="button" className="btn pr" style={{ flex: 1.4 }} disabled={busy || loading} onClick={() => save(close)}>{busy ? 'Saving…' : 'Save'}</button>
          </div>
          {del && <Confirm title="Delete this entry?" action="Delete" onClose={() => setDel(false)}
            body={<>“{draft.title}” will be deleted from this device. Older backups still contain it.</>}
            onConfirm={async () => { await removeEntry(entry.id); toast('Entry deleted', 'info'); close() }} />}
        </>
      )}
    </Sheet>
  )
}
