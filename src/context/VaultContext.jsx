/**
 * VaultContext — the single owner of the session encryption key.
 *
 * The AES key lives ONLY in a React ref (RAM). It is never persisted, never
 * put in state that devtools serialise, and is dropped on lock / auto-lock /
 * page close. Decrypted entry metadata is kept in memory only while unlocked;
 * password values are decrypted on demand (peek / copy / edit) and not cached.
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import * as Crypto from '../services/EncryptionService'
import * as DB from '../services/DatabaseService'
import * as Sync from '../services/SyncService'
import { canGzip, gzip, gunzip } from '../services/FileService'

const VaultCtx = createContext(null)
export const useVault = () => useContext(VaultCtx)

// lists = user-defined groups [{ id, name, color }] — stored (encrypted) with the settings, so they are part of every backup.
const DEFAULT_SETTINGS = { syncUrl: '', syncToken: '', autoLockMinutes: 5, lastBackupAt: null, lists: [] }
const SETTINGS_AAD = 'settings'
const dataAad = (id) => 'entry:' + id
const secretAad = (id) => 'entry:' + id + ':secret'
const fileAad = (id) => 'file:' + id

// Everything that lives in the encrypted `data` blob of an entry (besides the password value).
const pickData = (e) => {
  const isPw = e.type === 'password'
  return {
    title: e.title.trim(), type: e.type, username: isPw ? (e.username || '').trim() : '', favorite: !!e.favorite,
    content: isPw ? '' : e.content || '', listId: e.listId || null,
    note: isPw ? e.note || '' : '', due: e.due || null,
    tasks: (e.tasks || []).map((t) => ({ id: t.id, text: String(t.text || '').slice(0, 500), done: !!t.done, fav: !!t.fav, hidden: !!t.hidden })),
    files: (e.files || []).map((f) => ({ id: f.id, name: f.name, mime: f.mime, size: f.size }))
  }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

export function VaultProvider({ children }) {
  const keyRef = useRef(null) // 🔐 CryptoKey (non-extractable) — RAM only
  const failsRef = useRef(0)
  const [status, setStatus] = useState('loading') // loading | setup | locked | unlocked
  const [entries, setEntries] = useState([])
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)

  // ---------- boot ----------
  useEffect(() => {
    DB.requestPersistence()
    DB.getVaultHeader()
      .then((h) => setStatus(h ? 'locked' : 'setup'))
      .catch(() => setStatus('setup'))
  }, [])

  // ---------- helpers ----------
  const requireKey = () => {
    if (!keyRef.current) throw new Error('Vault is locked')
    return keyRef.current
  }

  const loadAll = useCallback(async (key) => {
    const recs = await DB.getAllEntryRecords()
    const out = []
    for (const r of recs) {
      try {
        const d = await Crypto.decrypt(key, r.data, dataAad(r.id))
        out.push({ note: '', due: null, tasks: [], files: [], ...d, id: r.id, createdAt: r.createdAt, updatedAt: r.updatedAt, hasSecret: !!r.secret })
      } catch {
        console.warn('Skipping unreadable entry', r.id) // tampered / corrupted record
      }
    }
    const sRec = await DB.getSettingsRecord()
    let s = DEFAULT_SETTINGS
    if (sRec) try { s = { ...DEFAULT_SETTINGS, ...(await Crypto.decrypt(key, sRec, SETTINGS_AAD)) } } catch { /* keep defaults */ }
    setEntries(out)
    setSettings(s)
    return s
  }, [])

  const encryptRecord = async (key, e, prev) => {
    const now = Date.now()
    const isPw = e.type === 'password'
    const data = pickData(e)
    return {
      id: e.id,
      createdAt: prev?.createdAt || now,
      updatedAt: now,
      data: await Crypto.encrypt(key, data, dataAad(e.id)),
      secret: isPw ? await Crypto.encrypt(key, e.content || '', secretAad(e.id)) : null
    }
  }

  // ---------- lock / unlock ----------
  const lock = useCallback(() => {
    keyRef.current = null
    setEntries([])
    setSettings(DEFAULT_SETTINGS)
    setStatus((s) => (s === 'unlocked' ? 'locked' : s))
  }, [])

  const setup = async (password) => {
    const { key, header } = await Crypto.createVaultHeader(password)
    const settingsBox = await Crypto.encrypt(key, DEFAULT_SETTINGS, SETTINGS_AAD)
    await DB.replaceVault({ header, settings: settingsBox, entries: [] })
    keyRef.current = key
    await loadAll(key)
    setStatus('unlocked')
  }

  const unlock = async (password) => {
    // Progressive delay after repeated failures (on top of PBKDF2's cost).
    if (failsRef.current >= 3) await sleep(Math.min(30_000, 1000 * 2 ** (failsRef.current - 3)))
    const header = await DB.getVaultHeader()
    try {
      const key = await Crypto.unlockVaultHeader(header, password)
      failsRef.current = 0
      keyRef.current = key
      await loadAll(key)
      setStatus('unlocked')
    } catch (e) {
      failsRef.current++
      throw e
    }
  }

  // ---------- entries ----------
  /** `addFiles`: [{ id, name, mime, size, bytes }] new attachments · `removeFileIds`: attachment ids to drop. */
  const saveEntry = async (draft, { addFiles = [], removeFileIds = [] } = {}) => {
    const key = requireKey()
    const id = draft.id || crypto.randomUUID()
    for (const f of addFiles) { // ZIP (gzip) → AES-GCM → IndexedDB. Plain bytes are never stored.
      const z = canGzip
      const box = await Crypto.encryptBytes(key, z ? await gzip(f.bytes) : f.bytes, fileAad(f.id))
      await DB.putFileRecord({ id: f.id, entryId: id, z: z ? 1 : 0, ...box })
    }
    if (removeFileIds.length) await DB.deleteFileRecords(removeFileIds)
    const prev = draft.id ? await DB.getEntryRecord(id) : null
    const rec = await encryptRecord(key, { ...draft, id }, prev)
    await DB.putEntryRecord(rec)
    const isPw = draft.type === 'password'
    const view = { ...pickData(draft), id, createdAt: rec.createdAt, updatedAt: rec.updatedAt, hasSecret: isPw }
    setEntries((list) => [view, ...list.filter((x) => x.id !== id)])
    return view
  }

  /** Decrypts + unzips an attachment on demand → Blob (never cached). */
  const getFileBlob = async (fileId, mime) => {
    const key = requireKey()
    const rec = await DB.getFileRecord(fileId)
    if (!rec) throw new Error('File not found')
    let bytes = await Crypto.decryptBytes(key, rec, fileAad(fileId))
    if (rec.z) bytes = await gunzip(bytes)
    return new Blob([bytes], { type: mime || 'application/octet-stream' })
  }

  const removeEntry = async (id) => {
    const e = entries.find((x) => x.id === id)
    if (e?.files?.length) await DB.deleteFileRecords(e.files.map((f) => f.id))
    await DB.deleteEntryRecord(id)
    setEntries((l) => l.filter((x) => x.id !== id))
  }

  /** Decrypts a password value on demand (never cached in state). */
  const revealSecret = async (id) => {
    const key = requireKey()
    const rec = await DB.getEntryRecord(id)
    return rec?.secret ? Crypto.decrypt(key, rec.secret, secretAad(id)) : ''
  }

  /** Re-encrypts only the metadata blob of one entry (the password value is untouched). */
  const patchData = async (id, patch) => {
    const key = requireKey()
    const rec = await DB.getEntryRecord(id)
    if (!rec) return
    const data = { ...(await Crypto.decrypt(key, rec.data, dataAad(id))), ...patch }
    const next = { ...rec, updatedAt: Date.now(), data: await Crypto.encrypt(key, data, dataAad(id)) }
    await DB.putEntryRecord(next)
    setEntries((l) => l.map((x) => (x.id === id ? { ...x, ...patch, updatedAt: next.updatedAt } : x)))
  }

  const toggleFavorite = async (id) => {
    const e = entries.find((x) => x.id === id)
    if (e) await patchData(id, { favorite: !e.favorite })
  }

  // ---------- settings ----------
  const saveSettings = async (patch) => {
    const key = requireKey()
    const next = { ...settings, ...patch }
    await DB.putSettingsRecord(await Crypto.encrypt(key, next, SETTINGS_AAD))
    setSettings(next)
    return next
  }

  // ---------- lists ----------
  const saveList = async ({ id, name, color }) => {
    const nm = (name || '').trim().slice(0, 30)
    if (!nm) throw new Error('Please enter a list name')
    const lists = settings.lists || []
    const item = { id: id || crypto.randomUUID(), name: nm, color }
    await saveSettings({ lists: id ? lists.map((l) => (l.id === id ? item : l)) : [...lists, item] })
    return item.id
  }
  /** Deleting a list never deletes entries — they simply become "no list". */
  const removeList = async (id) => {
    for (const e of entries.filter((x) => x.listId === id)) await patchData(e.id, { listId: null })
    await saveSettings({ lists: (settings.lists || []).filter((l) => l.id !== id) })
  }

  // ---------- master password ----------
  const changePassword = async (oldPw, newPw) => {
    const header = await DB.getVaultHeader()
    const oldKey = await Crypto.unlockVaultHeader(header, oldPw) // re-auth
    const { key: newKey, header: newHeader } = await Crypto.createVaultHeader(newPw)
    // Decrypt everything with the old key, re-encrypt with the new one, write atomically.
    const recs = await DB.getAllEntryRecords()
    const next = []
    for (const r of recs) {
      const data = await Crypto.decrypt(oldKey, r.data, dataAad(r.id))
      const secret = r.secret ? await Crypto.decrypt(oldKey, r.secret, secretAad(r.id)) : null
      next.push({
        ...r,
        data: await Crypto.encrypt(newKey, data, dataAad(r.id)),
        secret: secret !== null ? await Crypto.encrypt(newKey, secret, secretAad(r.id)) : null
      })
    }
    const files = []
    for (const f of await DB.getAllFileRecords()) {
      const bytes = await Crypto.decryptBytes(oldKey, f, fileAad(f.id))
      files.push({ id: f.id, entryId: f.entryId, z: f.z, ...(await Crypto.encryptBytes(newKey, bytes, fileAad(f.id))) })
    }
    const settingsBox = await Crypto.encrypt(newKey, settings, SETTINGS_AAD)
    await DB.replaceVault({ header: newHeader, settings: settingsBox, entries: next, files })
    keyRef.current = newKey
  }

  // ---------- backup / restore ----------
  const backup = async () => {
    const key = requireKey()
    const { syncUrl, syncToken } = settings
    if (!Sync.isValidScriptUrl(syncUrl) || !syncToken) throw new Error('Set up Google Sheets sync in Settings first')
    const [header, recs, sRec, fRecs] = await Promise.all([DB.getVaultHeader(), DB.getAllEntryRecords(), DB.getSettingsRecord(), DB.getAllFileRecords()])
    const blob = await Sync.buildBackup(key, header, recs, sRec, fRecs)
    await Sync.pushBackup(syncUrl, syncToken, blob)
    await saveSettings({ lastBackupAt: blob.timestamp })
    return blob.timestamp
  }

  /**
   * Replaces the local vault with the newest backup in the Sheet.
   * `password` = the master password that was active when that backup was made.
   */
  const restore = async (password, conn = settings) => {
    const url = (conn.syncUrl || '').trim()
    const token = (conn.syncToken || '').trim()
    const latest = await Sync.fetchLatestBackup(url, token)
    const opened = await Sync.openBackup(latest.encryptedPayload, password)
    await DB.replaceVault({ header: opened.header, settings: opened.settings, entries: opened.entries, files: opened.files })
    keyRef.current = opened.key
    failsRef.current = 0
    const s = await loadAll(opened.key)
    // Keep the connection details that just worked (e.g. restoring on a new device).
    if (s.syncUrl !== url || s.syncToken !== token) {
      const next = { ...s, syncUrl: url, syncToken: token }
      await DB.putSettingsRecord(await Crypto.encrypt(opened.key, next, SETTINGS_AAD))
      setSettings(next)
    }
    setStatus('unlocked')
    return opened.createdAt
  }

  const wipe = async () => {
    keyRef.current = null
    await DB.wipeDatabase()
    setEntries([])
    setSettings(DEFAULT_SETTINGS)
    setStatus('setup')
  }

  // ---------- auto-lock ----------
  useEffect(() => {
    if (status !== 'unlocked') return
    const ms = Math.max(1, Number(settings.autoLockMinutes) || 5) * 60_000
    let timer = setTimeout(lock, ms)
    let hiddenAt = 0
    const reset = () => {
      clearTimeout(timer)
      timer = setTimeout(lock, ms)
    }
    const onVis = () => {
      if (document.hidden) hiddenAt = Date.now()
      else if (hiddenAt && Date.now() - hiddenAt >= ms) lock() // timers are frozen in background on iOS
      else reset()
    }
    const evs = ['pointerdown', 'keydown', 'wheel', 'touchstart']
    evs.forEach((e) => window.addEventListener(e, reset, { passive: true }))
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('pagehide', lock)
    return () => {
      clearTimeout(timer)
      evs.forEach((e) => window.removeEventListener(e, reset))
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('pagehide', lock)
    }
  }, [status, settings.autoLockMinutes, lock])

  const value = { status, entries, settings, setup, unlock, lock, saveEntry, removeEntry, revealSecret, getFileBlob, toggleFavorite, saveList, removeList, saveSettings, changePassword, backup, restore, wipe }
  return <VaultCtx.Provider value={value}>{children}</VaultCtx.Provider>
}
