/**
 * LockScreen — full-screen overlay shown whenever the vault key is not in RAM.
 * Modes: setup (first run) · locked (unlock) · restore (new device, from Google Sheet backup)
 */
import { useState } from 'react'
import { useVault } from '../context/VaultContext'
import { Icon } from './Icons'
import { Button, Field, PasswordField, StrengthMeter, inputCls, Modal } from './ui'
import { isValidScriptUrl } from '../services/SyncService'

const MIN_LEN = 10

export default function LockScreen() {
  const { status, setup, unlock, restore, wipe } = useVault()
  const [mode, setMode] = useState(status === 'setup' ? 'setup' : 'locked')
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [url, setUrl] = useState('')
  const [token, setToken] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [shake, setShake] = useState(0)
  const [eraseOpen, setEraseOpen] = useState(false)
  const [eraseText, setEraseText] = useState('')

  const fail = (m) => { setErr(m); setShake((s) => s + 1) }
  const go = (m) => { setMode(m); setErr(''); setPw(''); setPw2('') }

  const submit = async (e) => {
    e.preventDefault()
    setErr('')
    if (mode === 'setup') {
      if (pw.length < MIN_LEN) return fail(`Use at least ${MIN_LEN} characters.`)
      if (pw !== pw2) return fail('Passwords do not match.')
    }
    if (mode === 'restore' && !isValidScriptUrl(url)) return fail('Enter a valid Apps Script Web App URL (…/exec).')
    setBusy(true)
    try {
      if (mode === 'setup') await setup(pw)
      else if (mode === 'locked') await unlock(pw)
      else await restore(pw, { syncUrl: url, syncToken: token })
    } catch (ex) {
      setPw('')
      fail(ex.message === 'WRONG_PASSWORD' ? 'Incorrect master password.' : ex.message || 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  const title = { setup: 'Create your vault', locked: 'Welcome back', restore: 'Restore from backup' }[mode]
  const sub = {
    setup: 'Choose a master password. It encrypts everything on this device and is never stored or sent anywhere.',
    locked: 'Enter your master password to unlock Brankas.',
    restore: 'Download your latest encrypted backup from Google Sheets and unlock it with the master password you used then.'
  }[mode]

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-gradient-to-br from-[#0078D4] via-[#4F6BED] to-[#8661C5]">
      {/* decorative Fluent blobs */}
      <div aria-hidden className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#00B7C3]/40 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-32 -right-20 h-96 w-96 rounded-full bg-[#E3008C]/30 blur-3xl" />
      <div className="relative flex min-h-full items-center justify-center px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(2rem,env(safe-area-inset-top))]">
        <form key={shake} onSubmit={submit} className={`w-full max-w-sm animate-rise rounded-2xl bg-white/95 p-7 shadow-fluent3 backdrop-blur dark:bg-[#292827]/95 ${shake ? 'animate-shake' : ''}`}>
          <div className="mb-5 flex flex-col items-center text-center">
            <img src="/favicon.svg" alt="" className="mb-3 h-16 w-16 rounded-2xl shadow-fluent2" />
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            <p className="mt-1.5 text-sm text-[#605E5C] dark:text-[#C8C6C4]">{sub}</p>
          </div>

          <div className="space-y-4">
            {mode === 'restore' && (
              <>
                <Field label="Apps Script Web App URL">
                  <input className={inputCls} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://script.google.com/macros/s/…/exec" inputMode="url" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
                </Field>
                <Field label="Sync token">
                  <PasswordField value={token} onChange={setToken} placeholder="Token from your old device" mono />
                </Field>
              </>
            )}
            <Field label={mode === 'restore' ? 'Master password of the backup' : 'Master password'}>
              <PasswordField value={pw} onChange={setPw} autoFocus placeholder="••••••••••" autoComplete={mode === 'setup' ? 'new-password' : 'current-password'} />
              {mode === 'setup' && <StrengthMeter password={pw} />}
            </Field>
            {mode === 'setup' && (
              <Field label="Confirm master password">
                <PasswordField value={pw2} onChange={setPw2} placeholder="••••••••••" autoComplete="new-password" />
              </Field>
            )}
            {mode === 'setup' && (
              <p className="flex gap-2 rounded-md bg-[#FFF4CE] p-3 text-xs text-[#323130] dark:bg-[#FFB900]/15 dark:text-[#FFE69A]">
                <Icon name="danger" className="h-4 w-4 shrink-0 text-[#C19C00]" />
                Zero-knowledge: if you forget this password, your data cannot be recovered by anyone.
              </p>
            )}
            {err && <p role="alert" className="flex items-center gap-2 text-sm font-medium text-[#C50F1F] dark:text-[#FF99A4]"><Icon name="error" className="h-4 w-4" />{err}</p>}

            <Button type="submit" busy={busy} className="w-full !min-h-[44px]">
              <Icon name={mode === 'restore' ? 'download' : mode === 'setup' ? 'shield' : 'lock'} className="h-[18px] w-[18px]" />
              {busy ? (mode === 'restore' ? 'Restoring…' : 'Deriving key…') : mode === 'setup' ? 'Create vault' : mode === 'locked' ? 'Unlock' : 'Restore & unlock'}
            </Button>
          </div>

          <div className="mt-5 flex flex-col items-center gap-2 text-sm">
            {mode === 'setup' && <button type="button" onClick={() => go('restore')} className="font-semibold text-[#0078D4] hover:underline dark:text-[#4BA0E8]">Restore from Google Sheet backup</button>}
            {mode === 'restore' && <button type="button" onClick={() => go(status === 'setup' ? 'setup' : 'locked')} className="font-semibold text-[#0078D4] hover:underline dark:text-[#4BA0E8]">← Back</button>}
            {mode === 'locked' && (
              <>
                <button type="button" onClick={() => go('restore')} className="font-semibold text-[#0078D4] hover:underline dark:text-[#4BA0E8]">Restore from backup</button>
                <button type="button" onClick={() => setEraseOpen(true)} className="text-xs text-[#605E5C] hover:underline dark:text-[#A19F9D]">Forgot password? Erase vault</button>
              </>
            )}
          </div>
          <p className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-[#8A8886]"><Icon name="shield" className="h-3.5 w-3.5" />AES-256-GCM · PBKDF2 600k · on-device only</p>
        </form>
      </div>

      <Modal open={eraseOpen} onClose={() => setEraseOpen(false)} title="Erase this vault?" icon="trash" iconCls="bg-[#FDE7E9] text-[#C50F1F]">
        <p className="mb-3 text-sm text-[#605E5C] dark:text-[#C8C6C4]">All local entries will be permanently deleted. Backups already in Google Sheets are not affected. Type <b>ERASE</b> to confirm.</p>
        <input className={inputCls} value={eraseText} onChange={(e) => setEraseText(e.target.value)} placeholder="ERASE" autoCapitalize="characters" />
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setEraseOpen(false)}>Cancel</Button>
          <Button variant="danger" disabled={eraseText !== 'ERASE'} onClick={async () => { await wipe(); setEraseOpen(false); go('setup') }}>Erase</Button>
        </div>
      </Modal>
    </div>
  )
}
