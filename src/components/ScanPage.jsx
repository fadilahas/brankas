/**
 * ScanPage — screenshot → entry. Text recognition runs on this device (Tesseract.js, WebAssembly);
 * nothing is uploaded. The user always reviews: easily-confused characters are highlighted in red.
 * The screenshot itself is NOT stored unless "Attach screenshot" is switched on (default off); then it is encrypted.
 */
import { useEffect, useRef, useState } from 'react'
import { useVault } from '../context/VaultContext'
import { useToast } from '../context/ToastContext'
import { recognize } from '../services/OcrService'
import { parseShot, AMBIGUOUS } from '../services/ParseService'
import { Header } from './Pages'
import { Icon } from './Icons'
import { Toggle } from './Sheet'

export default function ScanPage({ onBack, onSaved }) {
  const { saveEntry, settings } = useVault()
  const toast = useToast()
  const input = useRef()
  const [step, setStep] = useState('pick') // pick | read | review | error
  const [file, setFile] = useState(null)
  const [url, setUrl] = useState('')
  const [pct, setPct] = useState(0)
  const [f, setF] = useState({ title: '', user: '', pw: '', listId: '' })
  const [attach, setAttach] = useState(false)
  const [busy, setBusy] = useState(false)
  const lists = settings.lists || []
  useEffect(() => () => url && URL.revokeObjectURL(url), [url])

  const run = async (picked) => {
    setFile(picked); setUrl(URL.createObjectURL(picked)); setPct(0); setStep('read')
    try {
      const lines = await recognize(picked, setPct)
      const p = parseShot(lines)
      setF({ title: p.title, user: p.user, pw: p.pw, listId: '' })
      setStep('review')
      if (!p.title && !p.user && !p.pw) toast('No text found. Fill the fields yourself', 'info')
    } catch { setStep('error') }
  }
  const onPick = (e) => { const p = e.target.files[0]; e.target.value = ''; if (p) run(p) }

  const save = async () => {
    if (!f.title.trim()) return toast('Add a title first', 'error')
    if (!f.pw) return toast('Password cannot be empty', 'error')
    setBusy(true)
    try {
      const id = crypto.randomUUID()
      const files = attach ? [{ id, name: file.name || 'screenshot.png', mime: file.type || 'image/png', size: file.size }] : []
      const addFiles = attach ? [{ ...files[0], bytes: new Uint8Array(await file.arrayBuffer()) }] : []
      await saveEntry({ type: 'password', title: f.title, username: f.user, content: f.pw, listId: f.listId || null, files, tasks: [], favorite: false }, { addFiles })
      toast('Saved to Passwords', 'success')
      onSaved()
    } catch (ex) { toast(ex.message || 'Could not save', 'error') } finally { setBusy(false) }
  }

  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))
  const amb = [...f.pw].some((c) => AMBIGUOUS.has(c))
  return (
    <>
      <Header title="Scan screenshot" onBack={onBack} />
      {url && <div className="ocrbox"><img className="ocrimg" src={url} alt="Selected screenshot" /></div>}
      {step === 'pick' && (
        <>
          <div className="emp"><div className="big"><Icon name="scan" /></div><b>Turn a screenshot into an entry</b>Pick a screenshot with an email and a password. Reading happens on this device. Nothing is uploaded.</div>
          <input ref={input} type="file" accept="image/*" hidden onChange={onPick} aria-label="Choose screenshot" />
          <div className="row2"><button className="btn pr" onClick={() => input.current.click()}>Choose screenshot</button></div>
        </>
      )}
      {step === 'read' && (
        <div className="fld"><label>Reading text on this device… {pct}%</label><div className="bar"><i style={{ width: pct + '%', background: 'var(--ind)' }} /></div>
          <div style={{ fontSize: '.75rem', color: 'var(--mut)', marginTop: 8 }}>The first scan downloads about 6 MB of language data from this site. After that it works offline.</div></div>
      )}
      {step === 'error' && (
        <>
          <p className="err" role="alert">Could not read this image. If this is your first scan, connect to the internet once so the language data can download.</p>
          <div className="row2"><button className="btn s pr" onClick={onBack}>Cancel</button><button className="btn pr" onClick={() => file && run(file)}>Try again</button></div>
        </>
      )}
      {step === 'review' && (
        <>
          <div className="fld"><label htmlFor="s-t">Title</label><input id="s-t" value={f.title} onChange={set('title')} autoComplete="off" /></div>
          <div className="fld"><label htmlFor="s-u">Username or email</label><input id="s-u" value={f.user} onChange={set('user')} autoComplete="off" autoCapitalize="off" spellCheck={false} /></div>
          <div className="fld" style={amb ? { borderColor: 'rgba(229,72,77,.55)' } : undefined}>
            <label htmlFor="s-p">Password{amb && <span style={{ color: '#E08A00', float: 'right' }}>check the red characters</span>}</label>
            <input id="s-p" value={f.pw} onChange={set('pw')} autoComplete="off" autoCapitalize="off" spellCheck={false} />
            <div aria-hidden="true" style={{ marginTop: 6, wordBreak: 'break-all' }}>{[...f.pw].map((c, i) => <span key={i} className={`cc ${AMBIGUOUS.has(c) ? 'x' : ''}`}>{c}</span>)}</div>
          </div>
          {amb && <p style={{ margin: '8px 22px 0', fontSize: '.75rem', fontWeight: 600, color: 'var(--mut)', lineHeight: 1.45 }}>Letters like O/0, I/l/1, S/5 and B/8 look alike. Compare these with your screenshot before saving.</p>}
          {lists.length > 0 && <div className="fld"><label htmlFor="s-l">List</label><select id="s-l" value={f.listId} onChange={set('listId')}><option value="">No list</option>{lists.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select></div>}
          <div className="fld" style={{ background: 'var(--indT)', borderColor: 'transparent' }}>
            <div className="r"><div style={{ flex: 1 }}><b style={{ fontSize: '.8125rem' }}>Attach screenshot (encrypted)</b><div style={{ fontSize: '.6875rem', color: 'var(--mut)' }}>Off is safer: the image shows your password</div></div><Toggle on={attach} onChange={setAttach} label="Attach screenshot" /></div>
          </div>
          <p style={{ margin: '8px 22px 0', fontSize: '.75rem', color: 'var(--mut)', lineHeight: 1.45 }}>After saving, delete the screenshot from your gallery.</p>
          <div className="row2"><button className="btn s pr" onClick={onBack}>Cancel</button><button className="btn pr" style={{ flex: 1.4 }} disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save entry'}</button></div>
        </>
      )}
    </>
  )
}
