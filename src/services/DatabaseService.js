/**
 * DatabaseService — offline-first persistence in IndexedDB (via `idb`).
 *
 * SECURITY: this layer only ever sees CIPHERTEXT. Nothing readable is written:
 *   meta/'vault'    -> { salt, iterations, verifier:{iv,ct} }    (vault header)
 *   meta/'settings' -> { iv, ct }                                (encrypted settings)
 *   entries/<id>    -> { id, createdAt, updatedAt, data:{iv,ct}, secret:{iv,ct}|null }
 * `data`   = encrypted { title, type, username, favorite, content, note, tasks[], due, files[] meta, listId }
 * `secret` = encrypted password value (decrypted only on peek/copy/edit)
 */
import { openDB, deleteDB } from 'idb'

const DB_NAME = 'brankas'
const DB_VERSION = 4

let dbPromise
const db = () =>
  (dbPromise ??= openDB(DB_NAME, DB_VERSION, {
    upgrade(d) {
      if (d.objectStoreNames.contains('wallpaper')) d.deleteObjectStore('wallpaper') // v3: wallpaper feature removed
      if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta', { keyPath: 'id' })
      if (!d.objectStoreNames.contains('entries')) d.createObjectStore('entries', { keyPath: 'id' })
      if (!d.objectStoreNames.contains('files')) d.createObjectStore('files', { keyPath: 'id' }) // encrypted attachments
    }
  }))

// Ask the browser not to evict our data under storage pressure (important on iOS).
export const requestPersistence = () => navigator.storage?.persist?.().catch(() => false)

// ----- vault header & settings -----
export const getVaultHeader = async () => (await db()).get('meta', 'vault')
export const getSettingsRecord = async () => (await db()).get('meta', 'settings')
export const putSettingsRecord = async (box) => (await db()).put('meta', { id: 'settings', ...box })

// quick-unlock record (WebAuthn): holds only ciphertext — see BiometricService
export const getQuick = async () => (await db()).get('meta', 'quick')
export const putQuick = async (rec) => (await db()).put('meta', { id: 'quick', ...rec })
export const deleteQuick = async () => (await db()).delete('meta', 'quick')

// ----- attachments (ciphertext only): files/<id> -> { id, entryId, iv, ct, z } -----
export const getAllFileRecords = async () => (await db()).getAll('files')
export const getFileRecord = async (id) => (await db()).get('files', id)
export const putFileRecord = async (rec) => (await db()).put('files', rec)
export const deleteFileRecords = async (ids) => { const tx = (await db()).transaction('files', 'readwrite'); for (const id of ids) tx.store.delete(id); await tx.done }

// ----- entries CRUD -----
export const getAllEntryRecords = async () => (await db()).getAll('entries')
export const getEntryRecord = async (id) => (await db()).get('entries', id)
export const putEntryRecord = async (rec) => (await db()).put('entries', rec)
export const deleteEntryRecord = async (id) => (await db()).delete('entries', id)

/**
 * Atomically replaces the whole vault (header + settings + entries) in ONE
 * transaction. Used for vault creation, master-password change and restore,
 * so a crash can never leave data encrypted under two different keys.
 */
export async function replaceVault({ header, settings, entries, files }) {
  const tx = (await db()).transaction(['meta', 'entries', 'files'], 'readwrite')
  const meta = tx.objectStore('meta')
  const ents = tx.objectStore('entries')
  const fls = tx.objectStore('files')
  await Promise.all([meta.clear(), ents.clear(), fls.clear()])
  await meta.put({ id: 'vault', ...header })
  if (settings) await meta.put({ id: 'settings', iv: settings.iv, ct: settings.ct })
  for (const e of entries || []) await ents.put(e)
  for (const f of files || []) await fls.put(f)
  await tx.done
}

/** Irreversibly deletes the entire local database. */
export async function wipeDatabase() {
  if (dbPromise) (await dbPromise).close()
  dbPromise = undefined
  await deleteDB(DB_NAME)
}
