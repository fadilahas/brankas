/**
 * Brankas — Google Apps Script backup endpoint ("cold storage").
 *
 * ZERO-KNOWLEDGE: this script only ever receives an opaque, client-side
 * AES-256-GCM encrypted string. It cannot decrypt anything — neither can Google.
 *
 * Each backup is appended as a new row → full version history:
 *   [Timestamp, EncryptedDataBlob]   (very large blobs continue into the next columns,
 *                                     because a Sheets cell holds max 50,000 characters)
 *
 * NO EDITS REQUIRED when this script is created from the spreadsheet itself
 * (Extensions → Apps Script). Optional: set SPREADSHEET_ID to use another sheet.
 *
 * Access control: the Web App is deployed with access "Anyone", so a shared
 * secret TOKEN protects it. The FIRST valid request "claims" the script:
 * the SHA-256 hash of its token is stored in Script Properties and every later
 * request must present the same token. (Run resetToken() to release it.)
 */

const SPREADSHEET_ID = ''            // optional — leave empty to use the spreadsheet this script is bound to
const SHEET_NAME = 'Brankas Backups'
const MAX_BACKUPS = 30               // keep the newest N backups (older rows are pruned)
const CHUNK_SIZE = 45000             // < 50,000 char per-cell limit of Google Sheets
const MAX_PAYLOAD = 25 * 1024 * 1024 // reject absurdly large requests (attachments are limited to 10 MB in the app)
const TOKEN_PROP = 'BRANKAS_TOKEN_SHA256'

/** Health check (no data is ever returned via GET). */
function doGet() {
  return json_({ ok: true, service: 'brankas-backup', message: 'Endpoint is running. Use the Brankas app to back up.' })
}

/** Single entry point. Body (text/plain JSON): { action: 'ping'|'backup'|'restore', token, timestamp?, encryptedPayload? } */
function doPost(e) {
  const lock = LockService.getScriptLock()
  let locked = false
  try {
    const raw = e && e.postData && e.postData.contents
    if (!raw) return json_({ ok: false, error: 'Empty request' })
    if (raw.length > MAX_PAYLOAD) return json_({ ok: false, error: 'Payload too large' })

    let req
    try { req = JSON.parse(raw) } catch (_) { return json_({ ok: false, error: 'Invalid JSON' }) }

    // Serialise writes so concurrent syncs never interleave rows.
    locked = lock.tryLock(20000)
    if (!locked) return json_({ ok: false, error: 'Server busy, please retry' })

    if (!checkToken_(req.token)) return json_({ ok: false, error: 'Unauthorized: wrong sync token' })

    const sheet = getSheet_()
    switch (req.action) {
      case 'ping':    return json_({ ok: true, backups: Math.max(0, sheet.getLastRow() - 1) })
      case 'backup':  return json_(appendBackup_(sheet, req))
      case 'restore': return json_(latestBackup_(sheet))
      default:        return json_({ ok: false, error: 'Unknown action' })
    }
  } catch (err) {
    return json_({ ok: false, error: String((err && err.message) || err) })
  } finally {
    if (locked) lock.releaseLock()
  }
}

// ---------------------------------------------------------------- actions

function appendBackup_(sheet, req) {
  const blob = req.encryptedPayload
  const ts = Number(req.timestamp)
  // Only accept Brankas-format ciphertext — never arbitrary text/formulas.
  if (typeof blob !== 'string' || blob.indexOf('BRK1.') !== 0 || !/^BRK1\.[A-Za-z0-9+/=]+$/.test(blob)) {
    return { ok: false, error: 'Invalid encrypted payload' }
  }
  if (!isFinite(ts) || ts <= 0) return { ok: false, error: 'Invalid timestamp' }

  const chunks = []
  for (let i = 0; i < blob.length; i += CHUNK_SIZE) chunks.push(blob.substring(i, i + CHUNK_SIZE))
  const row = [new Date(ts)].concat(chunks)

  if (sheet.getMaxColumns() < row.length) sheet.insertColumnsAfter(sheet.getMaxColumns(), row.length - sheet.getMaxColumns())
  const r = sheet.getLastRow() + 1
  sheet.getRange(r, 2, 1, chunks.length).setNumberFormat('@') // store as plain text
  sheet.getRange(r, 1, 1, row.length).setValues([row])

  // Prune oldest backups beyond MAX_BACKUPS (row 1 = header).
  const count = sheet.getLastRow() - 1
  if (count > MAX_BACKUPS) sheet.deleteRows(2, count - MAX_BACKUPS)

  return { ok: true, row: r, backups: Math.min(count, MAX_BACKUPS), size: blob.length }
}

function latestBackup_(sheet) {
  const last = sheet.getLastRow()
  if (last < 2) return { ok: false, error: 'No backups found in the sheet' }
  const width = Math.max(2, sheet.getLastColumn())
  const values = sheet.getRange(last, 1, 1, width).getValues()[0]
  const ts = values[0] instanceof Date ? values[0].getTime() : Number(values[0])
  const blob = values.slice(1).filter(function (v) { return typeof v === 'string' && v }).join('')
  if (blob.indexOf('BRK1.') !== 0) return { ok: false, error: 'Latest row is not a valid backup' }
  return { ok: true, timestamp: ts, encryptedPayload: blob }
}

// ---------------------------------------------------------------- helpers

function checkToken_(token) {
  if (typeof token !== 'string' || token.length < 32 || token.length > 256) return false
  const props = PropertiesService.getScriptProperties()
  const hash = sha256Hex_(token)
  const stored = props.getProperty(TOKEN_PROP)
  if (!stored) { props.setProperty(TOKEN_PROP, hash); return true } // first use claims the endpoint
  // constant-time comparison
  let diff = stored.length ^ hash.length
  for (let i = 0; i < Math.min(stored.length, hash.length); i++) diff |= stored.charCodeAt(i) ^ hash.charCodeAt(i)
  return diff === 0
}

function sha256Hex_(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2) }).join('')
}

function getSheet_() {
  const ss = SPREADSHEET_ID ? SpreadsheetApp.openById(SPREADSHEET_ID) : SpreadsheetApp.getActiveSpreadsheet()
  if (!ss) throw new Error('No spreadsheet: create this script from Extensions → Apps Script, or set SPREADSHEET_ID')
  let sh = ss.getSheetByName(SHEET_NAME)
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME)
    sh.getRange(1, 1, 1, 2).setValues([['Timestamp', 'EncryptedDataBlob']]).setFontWeight('bold').setBackground('#0078D4').setFontColor('#FFFFFF')
    sh.setFrozenRows(1)
    sh.setColumnWidth(1, 180)
    sh.setColumnWidth(2, 420)
    sh.getRange('A:A').setNumberFormat('yyyy-mm-dd hh:mm:ss')
  }
  return sh
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON)
}

// ---------------------------------------------------------------- manual utilities (run from the editor)

/** Optional: run once from the editor to create the sheet and grant permissions. */
function setup() {
  getSheet_()
  Logger.log('Brankas sheet ready. Now Deploy → New deployment → Web app.')
}

/** Run this if you lost your sync token: the next request from the app claims the endpoint again. */
function resetToken() {
  PropertiesService.getScriptProperties().deleteProperty(TOKEN_PROP)
  Logger.log('Token released. Generate a new token in Brankas → Settings and press Test connection.')
}
