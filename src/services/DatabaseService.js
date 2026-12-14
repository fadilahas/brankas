/**
 * DatabaseService — offline-first persistence in IndexedDB (via `idb`).
 *
 * SECURITY: this layer only ever sees CIPHERTEXT. Nothing readable is written:
 *   meta/'vault'    -> { salt, iterations, verifier:{iv,ct} }    (vault header)
 *   meta/'settings' -> { iv, ct }                                (encrypted settings)
 *   entries/<id>    -> { id, createdAt, updatedAt, data:{iv,ct}, secret:{iv,ct}|null }
 * `data`   = encrypted { title, type, username, favorite, content(notes only) }
 * `secret` = encrypted password value (decrypted only on peek/copy/edit)
 */
import { openDB, deleteDB } from 'idb'

const DB_NAME = 'brankas'
const DB_VERSION = 1

let dbPromise
const db = () =>
  (dbPromise ??= openDB(DB_NAME, DB_VERSION, {
    upgrade(d) {
      if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta', { keyPath: 'id' })
      if (!d.objectStoreNames.contains('entries')) d.createObjectStore('entries', { keyPath: 'id' })
    }
  }))

// Ask the browser not to evict our data under storage pressure (important on iOS).
export const requestPersistence = () => navigator.storage?.persist?.().catch(() => false)

// ----- vault header & settings -----
export const getVaultHeader = async () => (await db()).get('meta', 'vault')
export const getSettingsRecord = async () => (await db()).get('meta', 'settings')
export const putSettingsRecord = async (box) => (await db()).put('meta', { id: 'settings', ...box })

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
export async function replaceVault({ header, settings, entries }) {
  const tx = (await db()).transaction(['meta', 'entries'], 'readwrite')
  const meta = tx.objectStore('meta')
  const ents = tx.objectStore('entries')
  await Promise.all([meta.clear(), ents.clear()])
  await meta.put({ id: 'vault', ...header })
  if (settings) await meta.put({ id: 'settings', iv: settings.iv, ct: settings.ct })
  for (const e of entries || []) await ents.put(e)
  await tx.done
}

/** Irreversibly deletes the entire local database. */
export async function wipeDatabase() {
  if (dbPromise) (await dbPromise).close()
  dbPromise = undefined
  await deleteDB(DB_NAME)
}
