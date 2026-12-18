/**
 * EncryptionService — all cryptography runs locally through the browser's
 * native Web Crypto API (no third-party crypto code is shipped).
 *
 *  • KDF:     PBKDF2-HMAC-SHA256, 600,000 iterations (OWASP 2023+), 16-byte random salt
 *  • Cipher:  AES-256-GCM (authenticated: any tampering makes decryption fail)
 *  • IV:      fresh 12-byte random IV for EVERY encryption — never reused
 *  • AAD:     each ciphertext is bound to its context (e.g. the entry id), so
 *             blobs cannot be swapped between records without detection
 *  • Keys:    derived as NON-EXTRACTABLE CryptoKey objects. They live in RAM only;
 *             even our own JS cannot export the raw key bytes.
 */
const te = new TextEncoder()
const td = new TextDecoder()

export const KDF_ITERATIONS = 600_000
const VERIFIER_PLAINTEXT = 'brankas:vault-verifier:v1'
const VERIFIER_AAD = 'vault-verifier'

// ---------- encoding helpers ----------
export function toB64(buf) {
  const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf)
  let s = ''
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000))
  return btoa(s)
}
export const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
export const randomBytes = (n) => crypto.getRandomValues(new Uint8Array(n))

// ---------- key derivation ----------
/** Master password + salt -> non-extractable AES-256-GCM key (RAM only). */
export async function deriveKey(password, saltB64, iterations = KDF_ITERATIONS) {
  const material = await crypto.subtle.importKey('raw', te.encode(password.normalize('NFKC')), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: fromB64(saltB64), iterations, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false, // non-extractable
    ['encrypt', 'decrypt']
  )
}

// ---------- encrypt / decrypt ----------
/** Encrypts any JSON-serialisable value. Returns { iv, ct } (base64). */
export async function encrypt(key, value, aad = '') {
  const iv = randomBytes(12)
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: te.encode(aad) }, key, te.encode(JSON.stringify(value)))
  return { iv: toB64(iv), ct: toB64(ct) }
}

/** Decrypts { iv, ct }. Throws if the key is wrong or data/AAD was tampered with. */
export async function decrypt(key, box, aad = '') {
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(box.iv), additionalData: te.encode(aad) }, key, fromB64(box.ct))
  return JSON.parse(td.decode(pt))
}

/** Binary variants (attachments, compressed backups). Same AES-256-GCM + AAD binding. */
export async function encryptBytes(key, bytes, aad = '') {
  const iv = randomBytes(12)
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: te.encode(aad) }, key, bytes)
  return { iv: toB64(iv), ct: toB64(ct) }
}
export async function decryptBytes(key, box, aad = '') {
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(box.iv), additionalData: te.encode(aad) }, key, fromB64(box.ct)))
}

// ---------- vault lifecycle ----------
/**
 * Creates a new vault header. Only the salt, iteration count and an encrypted
 * "verifier" are persisted; the password and key are never stored.
 */
export async function createVaultHeader(password) {
  const salt = toB64(randomBytes(16))
  const key = await deriveKey(password, salt)
  const verifier = await encrypt(key, VERIFIER_PLAINTEXT, VERIFIER_AAD)
  return { key, header: { salt, iterations: KDF_ITERATIONS, verifier } }
}

/** Derives the key and proves it is correct by decrypting the verifier. */
export async function unlockVaultHeader(header, password) {
  const key = await deriveKey(password, header.salt, header.iterations)
  try {
    if ((await decrypt(key, header.verifier, VERIFIER_AAD)) !== VERIFIER_PLAINTEXT) throw 0
  } catch {
    throw new Error('WRONG_PASSWORD')
  }
  return key
}

// ---------- utilities ----------
/** Unbiased cryptographically-secure password generator (rejection sampling). */
export function generatePassword(length = 20, { symbols = true } = {}) {
  const sets = ['ABCDEFGHJKLMNPQRSTUVWXYZ', 'abcdefghijkmnopqrstuvwxyz', '23456789', symbols ? '!@#$%^&*-_=+?' : '']
  const all = sets.join('')
  const pick = (set) => {
    const limit = 256 - (256 % set.length)
    for (;;) {
      const [r] = crypto.getRandomValues(new Uint8Array(1))
      if (r < limit) return set[r % set.length]
    }
  }
  // guarantee one char from each active set, then shuffle (Fisher–Yates with secure random)
  const out = sets.filter(Boolean).map(pick)
  while (out.length < length) out.push(pick(all))
  for (let i = out.length - 1; i > 0; i--) {
    const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1)
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out.join('')
}

/** Random URL-safe token (used as the Apps Script shared secret). */
export const generateToken = (bytes = 32) => toB64(randomBytes(bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

/** Rough password strength score 0–4 (length + character variety + common patterns). */
export function passwordStrength(pw = '') {
  if (!pw) return 0
  let pool = 0
  if (/[a-z]/.test(pw)) pool += 26
  if (/[A-Z]/.test(pw)) pool += 26
  if (/\d/.test(pw)) pool += 10
  if (/[^A-Za-z0-9]/.test(pw)) pool += 33
  let bits = pw.length * Math.log2(pool || 1)
  if (/(.)\1{2,}/.test(pw) || /^(password|qwerty|123456|admin|letmein)/i.test(pw)) bits /= 2
  return bits < 36 ? 0 : bits < 50 ? 1 : bits < 64 ? 2 : bits < 80 ? 3 : 4
}
