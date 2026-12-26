/**
 * BiometricService — quick unlock with the device's fingerprint / face (WebAuthn, PRF extension).
 *
 * How it stays zero-knowledge: the master password is encrypted with a key that only the device's
 * authenticator can produce (WebAuthn PRF output, released after fingerprint/face). Only that ciphertext
 * is stored (IndexedDB). No key or password is ever kept in plain form, the server never sees any of it,
 * and the quick-unlock record expires after 7 days, so the master password is needed again regularly.
 * Needs a browser/device that supports the WebAuthn PRF extension (Chrome on Android 9+ with a screen lock).
 */
import * as DB from './DatabaseService'
import { toB64, fromB64, randomBytes } from './EncryptionService'

export const QUICK_DAYS = 7
const enc = new TextEncoder(), dec = new TextDecoder()

export const isSupported = async () => {
  try { return !!window.PublicKeyCredential && (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()) } catch { return false }
}

const prfKey = async (credId, salt) => {
  const res = await navigator.credentials.get({
    publicKey: {
      challenge: randomBytes(32), rpId: location.hostname, userVerification: 'required', timeout: 60_000,
      allowCredentials: [{ type: 'public-key', id: fromB64(credId) }],
      extensions: { prf: { eval: { first: fromB64(salt) } } }
    }
  })
  const out = res.getClientExtensionResults()?.prf?.results?.first
  if (!out) throw new Error('This device cannot unlock with fingerprint')
  return crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', out), 'AES-GCM', false, ['encrypt', 'decrypt'])
}

/** Registers the device credential and stores the encrypted master password. Call while unlocked. */
export async function enable(masterPassword) {
  const cred = await navigator.credentials.create({
    publicKey: {
      challenge: randomBytes(32), rp: { name: 'Brankas', id: location.hostname },
      user: { id: randomBytes(16), name: 'brankas-owner', displayName: 'Brankas' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
      timeout: 60_000, extensions: { prf: {} }
    }
  })
  if (!cred.getClientExtensionResults()?.prf?.enabled) throw new Error('Fingerprint unlock is not supported by this browser or device')
  const credId = toB64(cred.rawId), salt = toB64(randomBytes(32))
  const key = await prfKey(credId, salt)
  const iv = randomBytes(12)
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(masterPassword))
  await DB.putQuick({ credId, salt, iv: toB64(iv), ct: toB64(new Uint8Array(ct)), at: Date.now() })
}

export const disable = () => DB.deleteQuick()

/** 'ready' | 'expired' | 'off' */
export async function state() {
  const q = await DB.getQuick().catch(() => null)
  if (!q) return 'off'
  return Date.now() - q.at > QUICK_DAYS * 86400_000 ? 'expired' : 'ready'
}

/** Asks for fingerprint/face and returns the master password. */
export async function getPassword() {
  const q = await DB.getQuick()
  if (!q || Date.now() - q.at > QUICK_DAYS * 86400_000) throw new Error('Please unlock with your master password')
  const key = await prfKey(q.credId, q.salt)
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(q.iv) }, key, fromB64(q.ct))
  return dec.decode(pt)
}
