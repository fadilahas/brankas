/** Settings — opened from the logo. Groups: Appearance, Feel, Security, Backup, Sharing, App, Danger zone. */
import { useEffect, useState } from 'react'
import { useVault } from '../context/VaultContext'
import { usePrefs } from '../context/PrefsContext'
import { useToast } from '../context/ToastContext'
import { useClipboard } from '../hooks/useClipboard'
import * as Bio from '../services/BiometricService'
import { generateToken } from '../services/EncryptionService'
import { isValidScriptUrl, pingScript } from '../services/SyncService'
import { fmtDateTime, fmtTime, plural } from '../theme'
import { Icon, Mark } from './Icons'
import Sheet, { Confirm, Segmented, SheetTitle, Toggle } from './Sheet'

const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const standalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone

const Row = ({ icon, color, title, sub, children, onClick, danger }) => {
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag className={`rw ${onClick ? 'pr' : ''}`} onClick={onClick} type={onClick ? 'button' : undefined}>
      <span className="ti" style={{ background: color + '26', color }}><Icon name={icon} /></span>
      <div className="x"><b style={danger ? { color: 'var(--bad)' } : undefined}>{title}</b>{sub && <small>{sub}</small>}</div>
      {children}{onClick && !children && <Icon name="chev" />}
    </Tag>
  )
}
const Group = ({ title, danger, children }) => <div className="grp"><h4 style={danger ? { color: 'var(--bad)' } : undefined}>{title}</h4><div className="gc">{children}</div></div>

export default function SettingsSheet({ onClose, onHealth }) {
  const v = useVault()
  const prefs = usePrefs()
  const toast = useToast()
  const [sub, setSub] = useState('') // backup | password | erase | bio
  const [bio, setBio] = useState({ ok: false, st: 'off' })
  const [inst, setInst] = useState(() => window.__bip || null)
  const refreshBio = () => Promise.all([Bio.isSupported(), Bio.state()]).then(([ok, st]) => setBio({ ok, st }))
  useEffect(() => { refreshBio() }, [])
  const connected = isValidScriptUrl(v.settings.syncUrl) && !!v.settings.syncToken
  const h = v.health

  const bioToggle = async (on) => {
    if (on) setSub('bio')
    else { await Bio.disable(); await refreshBio(); toast('Fingerprint unlock is off', 'info') }
  }
  const autoToggle = async (on) => {
    if (on && !connected) { toast('Set up Google Sheets backup first', 'error'); setSub('backup'); return }
    await v.saveSettings({ autoBackup: on }, { silent: true }); toast(on ? 'Auto backup is on' : 'Auto backup is off', 'info')
  }
  const install = async () => { if (!inst) return; inst.prompt(); await inst.userChoice; window.__bip = null; setInst(null) }

  return (
    <Sheet onClose={onClose} label="Settings">
      {(close) => (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '4px 20px' }}>
            <Mark size={52} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <input value={prefs.name} onChange={(e) => prefs.setPrefs({ name: e.target.value })} maxLength={40} aria-label="Your name" placeholder="Brankas Owner" autoComplete="off"
                style={{ width: '100%', background: 'none', border: 0, outline: 0, fontSize: '1.1875rem', fontWeight: 800 }} />
              <div style={{ fontSize: '.75rem', color: 'var(--mut)' }}>{plural(v.entries.length, 'entry')}, encrypted on this device</div>
            </div>
            <button className="back pr" onClick={close} aria-label="Close settings"><Icon name="x" /></button>
          </div>

          <Group title="Appearance">
            <Row icon="sun" color="#6C86D6" title="Theme"><Segmented label="Theme" value={prefs.theme} onChange={(theme) => prefs.setPrefs({ theme })} options={[['light', 'Light'], ['dark', 'Dark'], ['auto', 'Auto']]} /></Row>
            <Row icon="type" color="#D9A441" title="Text size"><Segmented label="Text size" value={prefs.textSize} onChange={(textSize) => prefs.setPrefs({ textSize })} options={[['s', 'S'], ['m', 'M'], ['l', 'L'], ['xl', 'XL']]} /></Row>
          </Group>
          <Group title="Feel">
            <Row icon="sound" color="#9378CC" title="Unlock sound"><Toggle on={prefs.unlockSound} onChange={(unlockSound) => prefs.setPrefs({ unlockSound })} label="Unlock sound" /></Row>
            <Row icon="vib" color="#E0795F" title="Vibrate on + button" sub="Android only"><Toggle on={prefs.vibrate} onChange={(vibrate) => prefs.setPrefs({ vibrate })} label="Vibrate on plus button" /></Row>
          </Group>
          <Group title="Security">
            <Row icon="shield" color="#2DB77B" title="Security health" sub={h ? `${h.weak.length} weak, ${Math.ceil(h.reused.length / 2)} duplicate` : 'Checking…'} onClick={() => { close(); setTimeout(onHealth, 230) }}>
              {h && <b style={{ color: 'var(--ok)' }}>{h.score}</b>}<Icon name="chev" />
            </Row>
            <Row icon="fp" color="#6C63FF" title="Fingerprint unlock" sub={!bio.ok ? 'Not available on this device' : bio.st === 'expired' ? 'Expired. Enter your master password to renew' : 'Master password needed every 7 days'}>
              <Toggle on={bio.st === 'ready'} onChange={bioToggle} label="Fingerprint unlock" />
            </Row>
            <Row icon="timer" color="#D9A441" title="Auto-lock" sub="After inactivity">
              <select aria-label="Auto-lock minutes" value={v.settings.autoLockMinutes} onChange={(e) => v.saveSettings({ autoLockMinutes: Number(e.target.value) }, { silent: true })} style={{ background: 'var(--indT)', border: 0, borderRadius: 10, padding: '8px 8px', fontWeight: 700, color: 'var(--acc)' }}>
                {[1, 2, 5, 10, 15, 30, 60].map((m) => <option key={m} value={m}>{m} min</option>)}
              </select>
            </Row>
            <Row icon="key" color="#8764B8" title="Change master password" onClick={() => setSub('password')} />
          </Group>
          <Group title="Backup">
            <Row icon="cloud" color="#5B8DEF" title="Google Sheets" sub={connected ? (v.settings.lastBackupAt ? `Connected, last backup ${fmtTime(v.settings.lastBackupAt)}` : 'Connected, no backup yet') : 'Not set up'} onClick={() => setSub('backup')} />
            <Row icon="up" color="#3E9E9B" title="Auto backup" sub="Quietly after changes, while online"><Toggle on={!!v.settings.autoBackup} onChange={autoToggle} label="Auto backup" /></Row>
          </Group>
          <Group title="Sharing">
            <Row icon="share" color="#9378CC" title="Share to Brankas" sub="Receive text from other apps (installed app, Android)"><Toggle on={prefs.share} onChange={(share) => prefs.setPrefs({ share })} label="Share to Brankas" /></Row>
          </Group>
          <Group title="App">
            {!standalone() && (inst ? <Row icon="dl" color="#6C63FF" title="Install app" sub="Add to home screen" onClick={install} />
              : <Row icon="dl" color="#6C63FF" title="Install app" sub={isIOS() ? 'In Safari tap Share, then Add to Home Screen' : 'Use the browser menu, then Install app'} />)}
            <Row icon="info" color="#6A678F" title="About" sub="Brankas 3.0, AES-256-GCM, zero-knowledge" />
          </Group>
          <Group title="Danger zone" danger>
            <Row icon="trash" color="#E5484D" title="Erase all data on this device" sub="Backups in Google Sheets are not affected" onClick={() => setSub('erase')} danger />
          </Group>

          {sub === 'backup' && <BackupSheet onClose={() => setSub('')} />}
          {sub === 'password' && <PasswordSheet onClose={() => setSub('')} />}
          {sub === 'bio' && <PromptSheet title="Turn on fingerprint unlock" body="Enter your master password once. It is encrypted so only your fingerprint or face can open it. You will need the master password again after 7 days." action="Turn on" onClose={() => setSub('')}
            onSubmit={async (pw) => { await v.enableQuick(pw); await refreshBio(); toast('Fingerprint unlock is on', 'success') }} />}
          {sub === 'erase' && <EraseSheet onClose={() => setSub('')} onErase={v.wipe} />}
        </>
      )}
    </Sheet>
  )
}

export function PromptSheet({ title, body, action, onClose, onSubmit, placeholder = 'Master password' }) {
  const toast = useToast()
  const [pw, setPw] = useState('')
  const [busy, setBusy] = useState(false)
  return (
    <Sheet onClose={onClose} label={title} busy={busy}>
      {(close) => (
        <form onSubmit={async (e) => { e.preventDefault(); if (!pw) return; setBusy(true); try { await onSubmit(pw); close() } catch (ex) { toast(ex.message === 'WRONG_PASSWORD' ? 'Wrong master password' : ex.name === 'NotAllowedError' ? 'Cancelled' : ex.message || 'Failed', 'error', 4500) } finally { setBusy(false) } }}>
          <SheetTitle>{title}</SheetTitle>
          <div style={{ padding: '6px 20px', color: 'var(--mut)', fontSize: '.84375rem', lineHeight: 1.5 }}>{body}</div>
          <div className="fld"><label htmlFor="pr-pw">{placeholder}</label><input id="pr-pw" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus autoComplete="current-password" /></div>
          <div className="row2"><button type="button" className="btn s pr" onClick={close}>Cancel</button><button type="submit" className="btn pr" style={{ flex: 1.4 }} disabled={busy || !pw}>{busy ? 'Working…' : action}</button></div>
        </form>
      )}
    </Sheet>
  )
}

function EraseSheet({ onClose, onErase }) {
  const [t, setT] = useState('')
  return (
    <Confirm title="Erase everything?" action="Erase" disabled={t !== 'ERASE'} onClose={onClose} onConfirm={onErase}
      body={<>This deletes all entries on this device for good. Backups in Google Sheets are not affected. Type <b>ERASE</b> to confirm.</>}
      extra={<div className="fld"><label htmlFor="er-t">Confirm</label><input id="er-t" value={t} onChange={(e) => setT(e.target.value)} placeholder="ERASE" autoCapitalize="characters" /></div>} />
  )
}

function PasswordSheet({ onClose }) {
  const v = useVault()
  const toast = useToast()
  const [a, setA] = useState(''), [b, setB] = useState(''), [c, setC] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (close) => {
    if (b.length < 10) return toast('New password needs at least 10 characters', 'error')
    if (b !== c) return toast('The new passwords do not match', 'error')
    setBusy(true)
    try { await v.changePassword(a, b); toast('Master password changed. Everything was re-encrypted', 'success', 4500); close() }
    catch (e) { toast(e.message === 'WRONG_PASSWORD' ? 'Wrong current password' : e.message, 'error') } finally { setBusy(false) }
  }
  return (
    <Sheet onClose={onClose} label="Change master password" busy={busy}>
      {(close) => (
        <>
          <SheetTitle>Change master password</SheetTitle>
          <div className="fld"><label htmlFor="cp-a">Current password</label><input id="cp-a" type="password" value={a} onChange={(e) => setA(e.target.value)} autoComplete="current-password" autoFocus /></div>
          <div className="fld"><label htmlFor="cp-b">New password (10+ characters)</label><input id="cp-b" type="password" value={b} onChange={(e) => setB(e.target.value)} autoComplete="new-password" /></div>
          <div className="fld"><label htmlFor="cp-c">Confirm new password</label><input id="cp-c" type="password" value={c} onChange={(e) => setC(e.target.value)} autoComplete="new-password" /></div>
          <p style={{ margin: '8px 22px 0', fontSize: '.75rem', color: 'var(--mut)', lineHeight: 1.45 }}>Every entry is re-encrypted. Old backups still need the old password, and fingerprint unlock must be turned on again.</p>
          <div className="row2"><button className="btn s pr" onClick={close}>Cancel</button><button className="btn pr" style={{ flex: 1.4 }} disabled={busy || !a || !b} onClick={() => submit(close)}>{busy ? 'Working…' : 'Change'}</button></div>
        </>
      )}
    </Sheet>
  )
}

function BackupSheet({ onClose }) {
  const v = useVault()
  const toast = useToast()
  const copy = useClipboard(60_000)
  const [url, setUrl] = useState(v.settings.syncUrl)
  const [token, setToken] = useState(v.settings.syncToken)
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState('')
  const [restore, setRestore] = useState(false)
  const dirty = url !== v.settings.syncUrl || token !== v.settings.syncToken
  const valid = isValidScriptUrl(url) && !!token
  const run = (name, fn) => async () => { setBusy(name); try { await fn() } catch (e) { toast(e.message || 'Failed', 'error', 5000) } finally { setBusy('') } }
  const save = run('save', async () => {
    if (url && !isValidScriptUrl(url)) throw new Error('URL must look like https://script.google.com/macros/s/…/exec')
    if (token && token.length < 32) throw new Error('Token needs at least 32 characters. Use the dice')
    await v.saveSettings({ syncUrl: url.trim(), syncToken: token.trim() }, { silent: true }); toast('Saved (encrypted)', 'success')
  })
  const test = run('test', async () => { const r = await pingScript(url, token); toast(`Connected. ${r.backups ?? 0} backup(s) in the sheet`, 'success') })
  const now = run('backup', async () => { await v.backup(); toast('Backup to Google Sheet successful', 'success') })
  return (
    <Sheet onClose={onClose} label="Google Sheets backup" busy={!!busy}>
      {(close) => (
        <>
          <SheetTitle>Google Sheets backup</SheetTitle>
          <p style={{ margin: '4px 22px 0', fontSize: '.78125rem', color: 'var(--mut)', lineHeight: 1.45 }}>Only an encrypted blob is sent. Google never sees your password or data.</p>
          <div className="fld"><label htmlFor="b-url">Apps Script Web App URL</label><input id="b-url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://script.google.com/macros/s/…/exec" inputMode="url" autoCapitalize="off" autoCorrect="off" spellCheck={false} /></div>
          <div className="fld"><label htmlFor="b-tok">Sync token (keep a copy, you need it on a new device)</label>
            <div className="r"><input id="b-tok" type={show ? 'text' : 'password'} value={token} onChange={(e) => setToken(e.target.value)} placeholder="Generate a token" autoComplete="off" spellCheck={false} />
              <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide token' : 'Show token'}><Icon name={show ? 'eyeoff' : 'eye'} /></button>
              <button type="button" onClick={() => setToken(generateToken())} aria-label="Generate token"><Icon name="dice" /></button>
              <button type="button" onClick={() => token && copy(token, 'Token copied')} aria-label="Copy token"><Icon name="copy" /></button></div></div>
          <div className="row2"><button className="btn pr" disabled={!dirty || busy === 'save'} onClick={save}>Save</button><button className="btn s pr" disabled={!valid || !!busy} onClick={test}>{busy === 'test' ? 'Testing…' : 'Test connection'}</button></div>
          <div className="row2"><button className="btn pr" disabled={dirty || !valid || !!busy} onClick={now}>{busy === 'backup' ? 'Backing up…' : 'Back up now'}</button><button className="btn s pr" disabled={!valid || !!busy} onClick={() => setRestore(true)}>Restore latest</button></div>
          <p style={{ margin: '10px 22px 0', fontSize: '.75rem', color: 'var(--mut)' }}>{dirty ? 'Save your changes before backing up.' : v.settings.lastBackupAt ? `Last backup: ${fmtDateTime(v.settings.lastBackupAt)}` : 'No backup yet.'}</p>
          {restore && <PromptSheet title="Restore latest backup" action="Restore" placeholder="Master password of the backup" onClose={() => setRestore(false)}
            body={<>This <b>replaces all data on this device</b> with the newest backup in your sheet. Enter the master password that was active when it was made.</>}
            onSubmit={async (pw) => { const ts = await v.restore(pw, { syncUrl: url, syncToken: token }); toast(`Restored backup from ${fmtDateTime(ts)}`, 'success', 5000) }} />}
        </>
      )}
    </Sheet>
  )
}
