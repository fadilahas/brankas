/**
 * SyncService — encrypted "cold storage" backup to Google Sheets via an
 * Apps Script Web App.
 *
 * ZERO-KNOWLEDGE: Google only ever receives one opaque string:
 *   encryptedPayload = "BRK1." + base64(JSON{ v, createdAt, salt, iterations, verifier, payload:{iv,ct} })
 * where `payload` is AES-256-GCM over ALL IndexedDB records (which are themselves
 * already ciphertext) — so even the number/size of entries is hidden.
 * Salt + verifier are included (they are not secret) so a backup can be
 * restored on a brand-new device with just the master password.
 */
import { encrypt, decrypt, encryptBytes, decryptBytes, unlockVaultHeader } from './EncryptionService'
import { canGzip, gzip, gunzip } from './FileService'

const PREFIX = 'BRK1.'
const TIMEOUT_MS = 180_000 // backups can carry attachments
// Only official Apps Script Web App URLs are accepted (also enforced by the CSP).
const URL_RE = /^https:\/\/script\.google\.com\/(?:a\/macros\/[^/]+\/|macros\/)s\/[\w-]+\/exec$/

export const isValidScriptUrl = (u) => URL_RE.test((u || '').trim())

const b64Json = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o))))
const unB64Json = (s) => JSON.parse(decodeURIComponent(escape(atob(s))))

/** Builds the encrypted backup blob from raw (already-encrypted) DB records. */
export async function buildBackup(key, header, records, settingsRecord, fileRecords = []) {
  const createdAt = Date.now()
  const inner = { entries: records, files: fileRecords, settings: settingsRecord ? { iv: settingsRecord.iv, ct: settingsRecord.ct } : null }
  // v2: the whole inner JSON (entries + attachments) is ZIP-compressed (gzip), THEN encrypted.
  const raw = new TextEncoder().encode(JSON.stringify(inner))
  const z = canGzip
  const payload = z ? await encryptBytes(key, await gzip(raw), 'backup:' + createdAt) : await encrypt(key, inner, 'backup:' + createdAt)
  const envelope = { v: z ? 2 : 1, z: z ? 1 : 0, app: 'brankas', createdAt, salt: header.salt, iterations: header.iterations, verifier: header.verifier, payload }
  return { timestamp: createdAt, encryptedPayload: PREFIX + b64Json(envelope) }
}

/** Opens a backup blob with the master password that was active when it was made. */
export async function openBackup(encryptedPayload, password) {
  if (typeof encryptedPayload !== 'string' || !encryptedPayload.startsWith(PREFIX)) throw new Error('INVALID_BACKUP')
  const env = unB64Json(encryptedPayload.slice(PREFIX.length))
  const header = { salt: env.salt, iterations: env.iterations, verifier: env.verifier }
  const key = await unlockVaultHeader(header, password) // throws WRONG_PASSWORD
  const aad = 'backup:' + env.createdAt
  const inner = env.z ? JSON.parse(new TextDecoder().decode(await gunzip(await decryptBytes(key, env.payload, aad)))) : await decrypt(key, env.payload, aad)
  return { key, header, entries: inner.entries || [], files: inner.files || [], settings: inner.settings, createdAt: env.createdAt }
}

/** POSTs to Apps Script. text/plain = "simple request" → no CORS preflight (Apps Script can't answer OPTIONS). */
async function callScript(url, body) {
  if (!isValidScriptUrl(url)) throw new Error('Invalid Apps Script URL')
  const ctl = new AbortController()
  const t = setTimeout(() => ctl.abort(), TIMEOUT_MS)
  try {
    const res = await fetch(url.trim(), {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body),
      redirect: 'follow',
      credentials: 'omit',
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
      signal: ctl.signal
    })
    if (!res.ok) throw new Error('HTTP ' + res.status)
    let json
    try { json = await res.json() } catch { throw new Error('Unexpected response — check the Web App access is "Anyone"') }
    if (!json.ok) throw new Error(json.error || 'Request rejected')
    return json
  } catch (e) {
    throw new Error(e.name === 'AbortError' ? 'Request timed out' : e.message || 'Network error')
  } finally {
    clearTimeout(t)
  }
}

/** Sends { timestamp, encryptedPayload } — appended as a new row (versioned history). */
export const pushBackup = (url, token, backup) => callScript(url, { action: 'backup', token, ...backup })

/** Fetches the most recent backup row: { timestamp, encryptedPayload }. */
export const fetchLatestBackup = (url, token) => callScript(url, { action: 'restore', token })

/** Connectivity / token check without writing anything. */
export const pingScript = (url, token) => callScript(url, { action: 'ping', token })
