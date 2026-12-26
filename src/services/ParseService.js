/** ParseService — turns OCR'd screenshot lines into entry fields (best effort; the user always reviews). */
const USER = /^(e-?mail|username|user ?name|user id|user|id|akun|login)\s*[:：]?\s*(.*)$/i
const PASS = /^(password|kata sandi|sandi|pin)\s*[:：]?\s*(.*)$/i
export function parseShot(rawLines) {
  const lines = rawLines.map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean)
  let user = '', pw = ''
  const title = (lines[0] || '').split(/[·|–:]|\s-\s/)[0].trim().slice(0, 60)
  for (let i = 0; i < lines.length; i++) {
    let m = lines[i].match(USER)
    if (m && !user) user = (m[2] || lines[i + 1] || '').trim()
    m = lines[i].match(PASS)
    if (m && !pw) pw = (m[2] || lines[i + 1] || '').trim()
  }
  return { title, user, pw }
}
// Characters that OCR (and people) commonly confuse: O/0, I/l/1, S/5, B/8.
export const AMBIGUOUS = new Set('O0Il1S5B8'.split(''))
