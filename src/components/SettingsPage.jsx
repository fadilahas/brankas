// Settings: Google Sheets backup/restore, security (auto-lock, master password), install, danger zone.
import { useEffect, useState } from 'react'
import { useVault } from '../context/VaultContext'
import { useToast } from '../context/ToastContext'
import { useClipboard } from '../hooks/useClipboard'
import { generateToken } from '../services/EncryptionService'
import { isValidScriptUrl, pingScript } from '../services/SyncService'
import { SECTIONS, fmtDateTime } from '../theme'
import { Icon } from './Icons'
import { Body, HeaderAction, PageHeader } from './Layout'
import { Button, Field, Modal, PasswordField, StrengthMeter, inputCls } from './ui'

function Card({ icon, iconCls, title, desc, children, danger }) {
  return (
    <section className={`mb-4 overflow-hidden rounded-xl bg-white shadow-fluent dark:bg-[#2D2C2B] ${danger ? 'ring-1 ring-[#C50F1F]/30' : ''}`}>
      <div className="flex items-start gap-3 border-b border-[#EDEBE9] p-4 dark:border-[#3B3A39]">
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white shadow-sm ${iconCls}`}><Icon name={icon} className="h-5 w-5" /></span>
        <div><h2 className="text-base font-semibold">{title}</h2>{desc && <p className="mt-0.5 text-[13px] text-[#605E5C] dark:text-[#A19F9D]">{desc}</p>}</div>
      </div>
      <div className="space-y-4 p-4">{children}</div>
    </section>
  )
}

const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone

export default function SettingsPage({ query, setQuery }) {
  const v = useVault()
  const toast = useToast()
  const copy = useClipboard(60_000)
  const [url, setUrl] = useState(v.settings.syncUrl)
  const [token, setToken] = useState(v.settings.syncToken)
  const [busy, setBusy] = useState('')
  const [restoreOpen, setRestoreOpen] = useState(false)
  const [pwOpen, setPwOpen] = useState(false)
  const [eraseOpen, setEraseOpen] = useState(false)
  const BLANK = { a: '', b: '', c: '', erase: '' }
  const [f, setF] = useState(BLANK)
  const [installEvt, setInstallEvt] = useState(() => window.__bip || null)

  useEffect(() => {
    const h = (e) => { e.preventDefault(); window.__bip = e; setInstallEvt(e) }
    window.addEventListener('beforeinstallprompt', h)
    return () => window.removeEventListener('beforeinstallprompt', h)
  }, [])

  const dirty = url !== v.settings.syncUrl || token !== v.settings.syncToken
  const run = (name, fn) => async () => {
    setBusy(name)
    try { await fn() } catch (e) { toast(e.message === 'WRONG_PASSWORD' ? 'Incorrect master password' : e.message || 'Failed', 'error', 5000) } finally { setBusy('') }
  }

  const saveConn = run('save', async () => {
    if (url && !isValidScriptUrl(url)) throw new Error('URL must look like https://script.google.com/macros/s/…/exec')
    if (token && token.length < 32) throw new Error('Token must be at least 32 characters — use Generate')
    await v.saveSettings({ syncUrl: url.trim(), syncToken: token.trim() })
    toast('Sync settings saved (encrypted)', 'success')
  })
  const test = run('test', async () => {
    const r = await pingScript(url, token)
    toast(`Connected ✓ ${r.backups ?? 0} backup(s) in sheet`, 'success')
  })
  const backupNow = run('backup', async () => { await v.backup(); toast('Backup to Google Sheet successful!', 'success') })
  const doRestore = run('restore', async () => {
    const ts = await v.restore(f.a, { syncUrl: url, syncToken: token })
    setRestoreOpen(false); setF((x) => ({ ...x, a: '' }))
    toast(`Restored backup from ${fmtDateTime(ts)}`, 'success', 5000)
  })
  const changePw = run('pw', async () => {
    if (f.b.length < 10) throw new Error('New password needs at least 10 characters')
    if (f.b !== f.c) throw new Error('New passwords do not match')
    await v.changePassword(f.a, f.b)
    setPwOpen(false); setF({ a: '', b: '', c: '', erase: '' })
    toast('Master password changed — all data re-encrypted', 'success', 5000)
  })
  const install = async () => { installEvt.prompt(); await installEvt.userChoice; window.__bip = null; setInstallEvt(null) }

  const S = SECTIONS.settings
  return (
    <>
      <PageHeader grad={S.grad} decor="settings" title="Settings" subtitle="Backup, security & app" query={query} setQuery={setQuery} actions={<HeaderAction icon="lock" label="Lock now" onClick={v.lock} />} />
      <Body>
        <Card icon="sheet" iconCls="bg-gradient-to-br from-[#0B6A0B] to-[#33A852]" title="Google Sheets backup" desc="Only an encrypted blob is sent. Google never sees your password or data.">
          <Field label="Apps Script Web App URL" hint="Deploy apps-script/Code.gs as a Web App (see README), then paste the …/exec URL.">
            <input className={inputCls} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://script.google.com/macros/s/…/exec" inputMode="url" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
          </Field>
          <Field label="Sync token" hint="Shared secret that stops strangers from writing to your sheet. The first request locks the script to this token — keep a copy for restoring on a new device.">
            <PasswordField value={token} onChange={setToken} placeholder="Generate a token" mono className="!pr-32"
              extra={<>
                <button type="button" onClick={() => setToken(generateToken())} title="Generate token" aria-label="Generate token" className="rounded p-2 text-[#107C10] hover:bg-[#DFF6DD] dark:text-[#54B054] dark:hover:bg-white/10"><Icon name="dice" className="h-[18px] w-[18px]" /></button>
                <button type="button" onClick={() => token && copy(token, 'Token copied')} title="Copy token" aria-label="Copy token" className="rounded p-2 text-[#0078D4] hover:bg-[#DEECF9] dark:text-[#4BA0E8] dark:hover:bg-white/10"><Icon name="copy" className="h-[18px] w-[18px]" /></button>
              </>} />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button onClick={saveConn} busy={busy === 'save'} disabled={!dirty} color="bg-[#107C10] hover:bg-[#0B6A0B]">Save</Button>
            <Button variant="secondary" onClick={test} busy={busy === 'test'} disabled={!isValidScriptUrl(url) || !token}>Test connection</Button>
          </div>
          <div className="grid gap-2 border-t border-[#EDEBE9] pt-4 dark:border-[#3B3A39] sm:grid-cols-2">
            <Button onClick={backupNow} busy={busy === 'backup'} disabled={dirty || !v.settings.syncUrl || !v.settings.syncToken}><Icon name="upload" />Back up now</Button>
            <Button variant="secondary" onClick={() => setRestoreOpen(true)} disabled={!isValidScriptUrl(url) || !token}><Icon name="download" />Restore latest backup</Button>
          </div>
          <p className="text-xs text-[#605E5C] dark:text-[#A19F9D]">{dirty ? 'Save your changes before backing up.' : v.settings.lastBackupAt ? `Last backup: ${fmtDateTime(v.settings.lastBackupAt)}` : 'No backup yet.'}</p>
        </Card>

        <Card icon="shield" iconCls={S.grad} title="Security" desc="Your key exists only in memory while unlocked.">
          <Field label="Auto-lock after inactivity">
            <select className={inputCls} value={v.settings.autoLockMinutes} onChange={(e) => v.saveSettings({ autoLockMinutes: Number(e.target.value) }).then(() => toast('Auto-lock updated', 'success'))}>
              {[1, 2, 5, 10, 15, 30, 60].map((m) => <option key={m} value={m}>{m} minute{m > 1 ? 's' : ''}</option>)}
            </select>
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setPwOpen(true)} color={S.btn}><Icon name="key" />Change master password</Button>
            <Button variant="secondary" onClick={v.lock}><Icon name="lock" />Lock now</Button>
          </div>
        </Card>

        {!isStandalone() && (
          <Card icon="phone" iconCls={SECTIONS.home.grad} title="Install Brankas" desc="Use it like a native app — works fully offline.">
            {installEvt ? <Button onClick={install}><Icon name="download" />Install app</Button>
              : isIOS() ? <p className="text-sm">In Safari tap <b>Share</b> <span aria-hidden>⎋</span> → <b>Add to Home Screen</b>.</p>
              : <p className="text-sm">Use your browser menu → <b>Install app</b> / <b>Add to Home screen</b>.</p>}
          </Card>
        )}

        <Card icon="danger" iconCls="bg-gradient-to-br from-[#A80000] to-[#E81123]" title="Danger zone" desc="Permanently delete everything stored on this device." danger>
          <Button variant="danger" onClick={() => setEraseOpen(true)}><Icon name="trash" />Erase all local data</Button>
        </Card>

        <p className="pb-8 pt-2 text-center text-xs text-[#8A8886]">Brankas 1.0 · AES-256-GCM · PBKDF2-SHA256 (600k) · Zero-knowledge</p>
      </Body>

      <Modal open={restoreOpen} onClose={() => { setRestoreOpen(false); setF(BLANK) }} title="Restore latest backup" icon="download" iconCls="bg-[#DFF6DD] text-[#107C10]">
        <p className="mb-3 text-sm text-[#605E5C] dark:text-[#C8C6C4]">This <b>replaces all local data</b> with the newest backup in your sheet. Enter the master password that was active when that backup was made.</p>
        <PasswordField value={f.a} onChange={(a) => setF((x) => ({ ...x, a }))} placeholder="Master password of the backup" autoFocus />
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => { setRestoreOpen(false); setF(BLANK) }}>Cancel</Button>
          <Button onClick={doRestore} busy={busy === 'restore'} disabled={!f.a} color="bg-[#107C10] hover:bg-[#0B6A0B]">Restore</Button>
        </div>
      </Modal>

      <Modal open={pwOpen} onClose={() => { setPwOpen(false); setF(BLANK) }} title="Change master password" icon="key" iconCls="bg-[#F1ECF8] text-[#8764B8]">
        <div className="space-y-3">
          <PasswordField value={f.a} onChange={(a) => setF((x) => ({ ...x, a }))} placeholder="Current password" autoComplete="current-password" autoFocus />
          <div><PasswordField value={f.b} onChange={(b) => setF((x) => ({ ...x, b }))} placeholder="New password (min. 10 chars)" autoComplete="new-password" /><StrengthMeter password={f.b} /></div>
          <PasswordField value={f.c} onChange={(c) => setF((x) => ({ ...x, c }))} placeholder="Confirm new password" autoComplete="new-password" />
          <p className="text-xs text-[#605E5C] dark:text-[#A19F9D]">Every entry is re-encrypted with the new key. Old backups still need the old password.</p>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => { setPwOpen(false); setF(BLANK) }}>Cancel</Button>
          <Button onClick={changePw} busy={busy === 'pw'} disabled={!f.a || !f.b} color={S.btn}>Change</Button>
        </div>
      </Modal>

      <Modal open={eraseOpen} onClose={() => { setEraseOpen(false); setF(BLANK) }} title="Erase all local data?" icon="trash" iconCls="bg-[#FDE7E9] text-[#C50F1F]">
        <p className="mb-3 text-sm text-[#605E5C] dark:text-[#C8C6C4]">This cannot be undone. Backups in Google Sheets are not affected. Type <b>ERASE</b> to confirm.</p>
        <input className={inputCls} value={f.erase} onChange={(e) => setF((x) => ({ ...x, erase: e.target.value }))} placeholder="ERASE" autoCapitalize="characters" />
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => { setEraseOpen(false); setF(BLANK) }}>Cancel</Button>
          <Button variant="danger" disabled={f.erase !== 'ERASE'} onClick={v.wipe}>Erase</Button>
        </div>
      </Modal>
    </>
  )
}
