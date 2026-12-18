/**
 * SettingsPanel — compact settings, opened by tapping the logo / "Brankas".
 * Desktop & tablet: popover under the brand. Phone: bottom sheet.
 * Rows: Brankas Owner (name) · Theme · Text size · Unlock Sound, then collapsible
 * Security · Google Sheets backup · Install app · Danger zone.
 */
import { useEffect, useRef, useState } from 'react'
import { useVault } from '../context/VaultContext'
import { useToast } from '../context/ToastContext'
import { usePrefs } from '../context/PrefsContext'
import { useClipboard } from '../hooks/useClipboard'
import { generateToken } from '../services/EncryptionService'
import { isValidScriptUrl, pingScript } from '../services/SyncService'
import { clearWallpaper, saveWallpaper } from '../services/WallpaperService'
import { fmtDateTime } from '../theme'
import { Icon } from './Icons'
import { Button, Field, Modal, PasswordField, Segmented, StrengthMeter, Toggle, inputCls } from './ui'

const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone
const BLANK = { a: '', b: '', c: '', erase: '' }

function Row({ icon, grad, label, children }) {
  return (
    <div className="flex min-h-[44px] items-center gap-2.5 px-3 py-1.5">
      <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-md text-white ${grad}`}><Icon name={icon} className="h-3.5 w-3.5" /></span>
      <span className="min-w-0 flex-1 truncate text-[0.8125rem]">{label}</span>
      {children}
    </div>
  )
}
function Acc({ id, open, setOpen, icon, grad, title, summary, danger, children }) {
  const on = open === id
  return (
    <div>
      <button type="button" onClick={() => setOpen(on ? '' : id)} aria-expanded={on} className="flex min-h-[44px] w-full items-center gap-2.5 px-3 py-1.5 text-left hover:bg-black/[.03] dark:hover:bg-white/5">
        <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-md text-white ${grad}`}><Icon name={icon} className="h-3.5 w-3.5" /></span>
        <span className={`flex-1 truncate text-[0.8125rem] ${danger ? 'text-[#C50F1F] dark:text-[#FF99A4]' : ''}`}>{title}</span>
        {summary && <span className="text-xs text-[#605E5C] dark:text-[#A19F9D]">{summary}</span>}
        <Icon name={on ? 'chevronDown' : 'chevron'} className="h-4 w-4 text-[#8A8886]" />
      </button>
      {on && <div className="space-y-3 px-3 pb-3 pt-1">{children}</div>}
    </div>
  )
}

export default function SettingsPanel({ onClose }) {
  const v = useVault()
  const prefs = usePrefs()
  const toast = useToast()
  const copy = useClipboard(60_000)
  const [open, setOpen] = useState('')
  const [url, setUrl] = useState(v.settings.syncUrl)
  const [token, setToken] = useState(v.settings.syncToken)
  const [busy, setBusy] = useState('')
  const [modal, setModal] = useState('') // restore | pw | erase
  const [f, setF] = useState(BLANK)
  const [installEvt, setInstallEvt] = useState(() => window.__bip || null)

  useEffect(() => {
    const k = (e) => e.key === 'Escape' && !modal && onClose()
    const h = (e) => { e.preventDefault(); window.__bip = e; setInstallEvt(e) }
    window.addEventListener('keydown', k); window.addEventListener('beforeinstallprompt', h)
    return () => { window.removeEventListener('keydown', k); window.removeEventListener('beforeinstallprompt', h) }
  }, [onClose, modal])

  const dirty = url !== v.settings.syncUrl || token !== v.settings.syncToken
  const connected = isValidScriptUrl(v.settings.syncUrl) && !!v.settings.syncToken
  const closeModal = () => { setModal(''); setF(BLANK) }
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
  const test = run('test', async () => { const r = await pingScript(url, token); toast(`Connected ✓ ${r.backups ?? 0} backup(s) in sheet`, 'success') })
  const backupNow = run('backup', async () => { await v.backup(); toast('Backup to Google Sheet successful!', 'success') })
  const doRestore = run('restore', async () => { const ts = await v.restore(f.a, { syncUrl: url, syncToken: token }); closeModal(); toast(`Restored backup from ${fmtDateTime(ts)}`, 'success', 5000) })
  const changePw = run('pw', async () => {
    if (f.b.length < 10) throw new Error('New password needs at least 10 characters')
    if (f.b !== f.c) throw new Error('New passwords do not match')
    await v.changePassword(f.a, f.b)
    closeModal(); toast('Master password changed — all data re-encrypted', 'success', 5000)
  })
  const install = async () => { installEvt.prompt(); await installEvt.userChoice; window.__bip = null; setInstallEvt(null) }

  const wpInput = useRef()
  const pickWp = async (e) => {
    const f = e.target.files[0]; e.target.value = ''
    if (!f) return
    try { await saveWallpaper(f); prefs.setPrefs({ wallpaper: true, wpRev: (prefs.wpRev || 0) + 1 }); toast('Home wallpaper updated', 'success') }
    catch (ex) { toast(ex.message || 'Could not use this image', 'error') }
  }
  const rmWp = async () => { await clearWallpaper(); prefs.setPrefs({ wallpaper: false }); toast('Wallpaper removed', 'info') }

  const green = 'bg-[#107C10] hover:bg-[#0B6A0B]'
  return (
    <div className="fixed inset-0 z-50 bg-black/30 md:bg-transparent" onMouseDown={(e) => e.target === e.currentTarget && !modal && onClose()}>
      <div role="dialog" aria-label="Settings"
        className="absolute inset-x-0 bottom-0 max-h-[90dvh] animate-sheet overflow-y-auto rounded-t-2xl border border-[#E1DFDD] bg-white pb-[env(safe-area-inset-bottom)] shadow-fluent3 dark:border-[#2B2A29] dark:bg-[#1B1A19] md:inset-x-auto md:bottom-auto md:left-3 md:top-[72px] md:max-h-[calc(100dvh-88px)] md:w-[372px] md:animate-rise md:rounded-xl md:pb-0">
        <div className="sticky top-0 z-10 flex h-12 items-center justify-between border-b border-[#E1DFDD] bg-white px-4 dark:border-[#2B2A29] dark:bg-[#1B1A19]">
          <h2 className="text-base">Settings</h2>
          <button onClick={onClose} aria-label="Close settings" className="-mr-2 rounded-md p-2 text-[#605E5C] hover:bg-black/5 dark:text-[#C8C6C4] dark:hover:bg-white/10"><Icon name="close" /></button>
        </div>

        <div className="divide-y divide-[#E1DFDD] dark:divide-[#2B2A29]">
          <Row icon="user" grad="bg-[#6C86D6]" label="Brankas Owner">
            <input value={prefs.name} onChange={(e) => prefs.setPrefs({ name: e.target.value })} maxLength={40} aria-label="Brankas Owner name" placeholder="Brankas Owner" autoComplete="off"
              className="w-[150px] rounded-md border border-[#C8C6C4] bg-black/[.03] px-2.5 py-1 text-[0.8125rem] outline-none focus:border-[#0078D4] dark:border-[#484644] dark:bg-white/5" />
          </Row>
          <Row icon="sun" grad="bg-[#E0795F]" label="Theme">
            <Segmented label="Theme" value={prefs.theme} onChange={(theme) => prefs.setPrefs({ theme })}
              options={[{ v: 'light', icon: 'sun', label: 'Lt', title: 'Light' }, { v: 'dark', icon: 'moon', label: 'Dk', title: 'Dark' }, { v: 'auto', icon: 'auto', label: 'Au', title: 'Auto (follow system)' }]} />
          </Row>
          <Row icon="text" grad="bg-[#D9A441]" label="Text size">
            <Segmented label="Text size" value={prefs.textSize} onChange={(textSize) => prefs.setPrefs({ textSize })}
              options={[{ v: 's', label: 'S', title: 'Small' }, { v: 'm', label: 'M', title: 'Medium' }, { v: 'l', label: 'L', title: 'Large' }, { v: 'xl', label: 'XL', title: 'Extra large' }]} />
          </Row>
          <Row icon="image" grad="bg-[#3E9E9B]" label="Home wallpaper">
            <input ref={wpInput} type="file" accept="image/*" hidden onChange={pickWp} aria-label="Choose wallpaper image" />
            <button type="button" onClick={() => wpInput.current?.click()} className="rounded-md px-2.5 py-1 text-xs text-[#6C86D6] hover:bg-black/5 dark:text-[#8FA2F0] dark:hover:bg-white/10">{prefs.wallpaper ? 'Change' : 'Choose'}</button>
            {prefs.wallpaper && <button type="button" onClick={rmWp} className="rounded-md px-2.5 py-1 text-xs text-[#C50F1F] hover:bg-black/5 dark:text-[#FF99A4] dark:hover:bg-white/10">Remove</button>}
          </Row>
          <p className="px-3 pb-2 text-[0.6875rem] font-normal text-[#605E5C] dark:text-[#A19F9D]">Wallpaper: Home only, saved on this device only — not encrypted, not in backups.</p>
          <Row icon="volume" grad="bg-[#3E9E9B]" label="Unlock Sound">
            <Toggle checked={prefs.unlockSound} onChange={(unlockSound) => prefs.setPrefs({ unlockSound })} label="Unlock Sound" />
          </Row>

          <Acc id="security" open={open} setOpen={setOpen} icon="shield" grad="bg-[#9378CC]" title="Security" summary={`Auto-lock ${v.settings.autoLockMinutes} min`}>
            <Field label="Auto-lock after inactivity">
              <select className={inputCls} value={v.settings.autoLockMinutes} onChange={(e) => v.saveSettings({ autoLockMinutes: Number(e.target.value) }).then(() => toast('Auto-lock updated', 'success'))}>
                {[1, 2, 5, 10, 15, 30, 60].map((m) => <option key={m} value={m}>{m} minute{m > 1 ? 's' : ''}</option>)}
              </select>
            </Field>
            <Button onClick={() => setModal('pw')} color="bg-[#8764B8] hover:bg-[#6F4FA0]"><Icon name="key" />Change master password</Button>
          </Acc>

          <Acc id="sheet" open={open} setOpen={setOpen} icon="sheet" grad="bg-[#7FA866]" title="Google Sheets backup" summary={connected ? 'Connected' : 'Not set'}>
            <p className="text-xs text-[#605E5C] dark:text-[#A19F9D]">Only an encrypted blob is sent. Google never sees your password or data.</p>
            <Field label="Apps Script Web App URL">
              <input className={`${inputCls} font-mono font-normal`} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://script.google.com/macros/s/…/exec" inputMode="url" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
            </Field>
            <Field label="Sync token" hint="Keep a copy — you need it to restore on a new device.">
              <PasswordField value={token} onChange={setToken} placeholder="Generate a token" mono className="!pr-32"
                extra={<>
                  <button type="button" onClick={() => setToken(generateToken())} title="Generate token" aria-label="Generate token" className="rounded p-2 text-[#107C10] hover:bg-black/5 dark:text-[#54B054] dark:hover:bg-white/10"><Icon name="dice" className="h-[18px] w-[18px]" /></button>
                  <button type="button" onClick={() => token && copy(token, 'Token copied')} title="Copy token" aria-label="Copy token" className="rounded p-2 text-[#0078D4] hover:bg-black/5 dark:text-[#4BA0E8] dark:hover:bg-white/10"><Icon name="copy" className="h-[18px] w-[18px]" /></button>
                </>} />
            </Field>
            <div className="flex flex-wrap gap-2">
              <Button onClick={saveConn} busy={busy === 'save'} disabled={!dirty} color={green}>Save</Button>
              <Button variant="secondary" onClick={test} busy={busy === 'test'} disabled={!isValidScriptUrl(url) || !token}>Test connection</Button>
            </div>
            <div className="grid gap-2 border-t border-[#E1DFDD] pt-3 dark:border-[#2B2A29]">
              <Button onClick={backupNow} busy={busy === 'backup'} disabled={dirty || !connected}><Icon name="upload" />Back up now</Button>
              <Button variant="secondary" onClick={() => setModal('restore')} disabled={!isValidScriptUrl(url) || !token}><Icon name="download" />Restore latest backup</Button>
            </div>
            <p className="text-xs text-[#605E5C] dark:text-[#A19F9D]">{dirty ? 'Save your changes before backing up.' : v.settings.lastBackupAt ? `Last backup: ${fmtDateTime(v.settings.lastBackupAt)}` : 'No backup yet.'}</p>
          </Acc>

          {!isStandalone() && (
            <Acc id="install" open={open} setOpen={setOpen} icon="phone" grad="bg-[#3E9E9B]" title="Install app">
              {installEvt ? <Button onClick={install}><Icon name="download" />Install app</Button>
                : isIOS() ? <p className="text-sm">In Safari tap <b>Share</b> → <b>Add to Home Screen</b>.</p>
                : <p className="text-sm">Use your browser menu → <b>Install app</b> / <b>Add to Home screen</b>.</p>}
            </Acc>
          )}

          <Acc id="danger" open={open} setOpen={setOpen} danger icon="danger" grad="bg-[#6C86D6]" title="Danger zone">
            <p className="text-xs text-[#605E5C] dark:text-[#A19F9D]">Permanently deletes everything stored on this device. Backups in Google Sheets are not affected.</p>
            <Button variant="danger" onClick={() => setModal('erase')}><Icon name="trash" />Erase all local data</Button>
          </Acc>
        </div>
        <p className="py-3 text-center text-[0.6875rem] text-[#8A8886]">Brankas 2.2 · AES-256-GCM · Zero-knowledge</p>
      </div>

      <Modal open={modal === 'restore'} onClose={closeModal} title="Restore latest backup" icon="download" iconCls="bg-[#DFF6DD] text-[#107C10]">
        <p className="mb-3 text-sm text-[#605E5C] dark:text-[#C8C6C4]">This <b>replaces all local data</b> with the newest backup in your sheet. Enter the master password that was active when that backup was made.</p>
        <PasswordField value={f.a} onChange={(a) => setF((x) => ({ ...x, a }))} placeholder="Master password of the backup" autoFocus />
        <div className="mt-4 flex justify-end gap-2"><Button variant="secondary" onClick={closeModal}>Cancel</Button><Button onClick={doRestore} busy={busy === 'restore'} disabled={!f.a} color={green}>Restore</Button></div>
      </Modal>
      <Modal open={modal === 'pw'} onClose={closeModal} title="Change master password" icon="key" iconCls="bg-[#F1ECF8] text-[#8764B8]">
        <div className="space-y-3">
          <PasswordField value={f.a} onChange={(a) => setF((x) => ({ ...x, a }))} placeholder="Current password" autoComplete="current-password" autoFocus />
          <div><PasswordField value={f.b} onChange={(b) => setF((x) => ({ ...x, b }))} placeholder="New password (min. 10 chars)" autoComplete="new-password" /><StrengthMeter password={f.b} /></div>
          <PasswordField value={f.c} onChange={(c) => setF((x) => ({ ...x, c }))} placeholder="Confirm new password" autoComplete="new-password" />
          <p className="text-xs text-[#605E5C] dark:text-[#A19F9D]">Every entry is re-encrypted with the new key. Old backups still need the old password.</p>
        </div>
        <div className="mt-4 flex justify-end gap-2"><Button variant="secondary" onClick={closeModal}>Cancel</Button><Button onClick={changePw} busy={busy === 'pw'} disabled={!f.a || !f.b} color="bg-[#8764B8] hover:bg-[#6F4FA0]">Change</Button></div>
      </Modal>
      <Modal open={modal === 'erase'} onClose={closeModal} title="Erase all local data?" icon="trash" iconCls="bg-[#FDE7E9] text-[#C50F1F]">
        <p className="mb-3 text-sm text-[#605E5C] dark:text-[#C8C6C4]">This cannot be undone. Type <b>ERASE</b> to confirm.</p>
        <input className={inputCls} value={f.erase} onChange={(e) => setF((x) => ({ ...x, erase: e.target.value }))} placeholder="ERASE" autoCapitalize="characters" />
        <div className="mt-4 flex justify-end gap-2"><Button variant="secondary" onClick={closeModal}>Cancel</Button><Button variant="danger" disabled={f.erase !== 'ERASE'} onClick={v.wipe}>Erase</Button></div>
      </Modal>
    </div>
  )
}
