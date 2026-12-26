/**
 * LockScreen — gradient + glass card. Modes: setup (first run) · locked ("Welcome Back" + name) · restore (new device).
 * No wallpaper ever appears here. Empty/short/wrong passwords shake the card and say what is wrong.
 */
import { useEffect, useState } from 'react'
import { useVault } from '../context/VaultContext'
import { usePrefs } from '../context/PrefsContext'
import { prime, playUnlock } from '../services/SoundService'
import { isValidScriptUrl } from '../services/SyncService'
import { passwordStrength } from '../services/EncryptionService'
import * as Bio from '../services/BiometricService'
import { CREDIT } from '../theme'
import { Mark, Icon } from './Icons'
import { Confirm } from './Sheet'

const MIN_LEN = 10

export default function LockScreen() {
  const { status, setup, unlock, unlockQuick, restore, wipe } = useVault()
  const { displayName, unlockSound } = usePrefs()
  const [mode, setMode] = useState(status === 'setup' ? 'setup' : 'locked')
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [url, setUrl] = useState('')
  const [token, setToken] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [shake, setShake] = useState(0)
  const [bio, setBio] = useState(false)
  const [erase, setErase] = useState(false)

  useEffect(() => { let live = true; Promise.all([Bio.isSupported(), Bio.state()]).then(([ok, st]) => live && setBio(ok && st === 'ready')); return () => { live = false } }, [])

  const fail = (m) => { setErr(m); setShake((n) => n + 1) }
  const go = (m) => { setMode(m); setErr(''); setPw(''); setPw2('') }
  const finish = () => { if (unlockSound) playUnlock() }

  const submit = async (e) => {
    e.preventDefault()
    setErr('')
    if (!pw) return fail(mode === 'setup' ? 'Choose a master password.' : 'Enter your master password.')
    if (mode === 'setup') {
      if (pw.length < MIN_LEN) return fail(`Use at least ${MIN_LEN} characters.`)
      if (pw !== pw2) return fail('The two passwords do not match.')
    }
    if (mode === 'restore' && !isValidScriptUrl(url)) return fail('Enter a valid Apps Script Web App URL (ends with /exec).')
    prime()
    setBusy(true)
    try {
      if (mode === 'setup') await setup(pw)
      else if (mode === 'locked') await unlock(pw)
      else await restore(pw, { syncUrl: url, syncToken: token })
      finish()
    } catch (ex) {
      setPw('')
      fail(ex.message === 'WRONG_PASSWORD' ? 'Wrong master password. Try again.' : ex.message || 'Something went wrong.')
    } finally { setBusy(false) }
  }

  const fingerprint = async () => {
    prime(); setErr(''); setBusy(true)
    try { await unlockQuick(); finish() } catch (ex) { fail(ex.name === 'NotAllowedError' ? 'Fingerprint was cancelled. Use your master password.' : ex.message || 'Use your master password.') } finally { setBusy(false) }
  }

  const s = passwordStrength(pw)
  return (
    <div className="lk">
      <div className="lkc">
        <form key={shake} onSubmit={submit} noValidate className={`gl ${shake ? 'shake' : ''}`} aria-label="Unlock Brankas">
          <Mark inv size={58} />
          <h1>{mode === 'locked' ? <>Welcome Back<br />{displayName}</> : mode === 'setup' ? 'Create your vault' : 'Restore from backup'}</h1>
          {mode !== 'locked' && <p className="sub">{mode === 'setup' ? 'Choose a master password. It encrypts everything on this device and is never stored or sent anywhere.' : 'Download your latest encrypted backup from Google Sheets and unlock it with the master password you used then.'}</p>}

          {mode === 'locked' && bio && (
            <>
              <button type="button" className="fp pr" onClick={fingerprint} aria-label="Unlock with fingerprint" disabled={busy}><Icon name="fp" /></button>
              <div style={{ fontSize: '.8125rem', fontWeight: 600, opacity: .9 }}>Touch the sensor to unlock</div>
            </>
          )}

          {mode === 'restore' && (
            <>
              <label>Apps Script Web App URL<input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://script.google.com/macros/s/…/exec" inputMode="url" autoCapitalize="off" autoCorrect="off" spellCheck={false} style={{ letterSpacing: 0, textAlign: 'left' }} /></label>
              <label>Sync token<input type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder="Token from your old device" autoComplete="off" style={{ letterSpacing: 0, textAlign: 'left' }} /></label>
            </>
          )}

          <input type="password" aria-label={mode === 'restore' ? 'Master password of the backup' : 'Master password'} value={pw} onChange={(e) => setPw(e.target.value)} autoFocus={!bio}
            placeholder={bio && mode === 'locked' ? 'Use master password' : 'Master password'} autoComplete={mode === 'setup' ? 'new-password' : 'current-password'} />
          {mode === 'setup' && pw && <div className="str" aria-hidden="true">{[0, 1, 2, 3, 4].map((i) => <i key={i} style={i <= s ? { background: s < 2 ? '#FF8A8F' : s < 3 ? '#FFC24B' : '#7BE0A8' } : undefined} />)}</div>}
          {mode === 'setup' && <input type="password" aria-label="Confirm master password" value={pw2} onChange={(e) => setPw2(e.target.value)} placeholder="Confirm master password" autoComplete="new-password" style={{ marginTop: 10 }} />}
          {mode === 'setup' && <div className="note">Zero-knowledge: if you forget this password, nobody can recover your data, not even us.</div>}

          <div className="er" role="alert">{err}</div>
          <button type="submit" className="go pr" disabled={busy}>{busy ? (mode === 'restore' ? 'Restoring…' : 'Unlocking…') : mode === 'setup' ? 'Create vault' : mode === 'locked' ? 'Unlock' : 'Restore and unlock'}</button>

          {mode === 'setup' && <button type="button" className="link" onClick={() => go('restore')}>Restore from Google Sheet backup</button>}
          {mode === 'restore' && <button type="button" className="link" onClick={() => go(status === 'setup' ? 'setup' : 'locked')}>Back</button>}
          {mode === 'locked' && <button type="button" className="link" onClick={() => go('restore')}>Restore from backup</button>}
          {mode === 'locked' && <button type="button" className="link" style={{ fontWeight: 600, opacity: .8 }} onClick={() => setErase(true)}>Forgot password? Erase vault</button>}
        </form>
      </div>
      <div className="cr">{CREDIT}</div>
      {erase && <EraseSheet onClose={() => setErase(false)} onErase={async () => { await wipe(); go('setup') }} />}
    </div>
  )
}

function EraseSheet({ onClose, onErase }) {
  const [t, setT] = useState('')
  return (
    <Confirm title="Erase this vault?" action="Erase" onClose={onClose} disabled={t !== 'ERASE'} onConfirm={onErase}
      body={<>All entries on this device will be deleted for good. Backups already in Google Sheets are not affected. Type <b>ERASE</b> to confirm.</>}
      extra={<div className="fld"><label>Confirm</label><input value={t} onChange={(e) => setT(e.target.value)} placeholder="ERASE" autoCapitalize="characters" aria-label="Type ERASE" /></div>} />
  )
}
