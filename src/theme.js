// Design tokens shared by JS. Colours for the UI itself live in ui.css (CSS variables).
export const CREDIT = 'Aplikasi Brankas by Fadhillah Andi Sudibyo™ 2026'
export const LIST_COLORS = ['#3F7BE0', '#8B6FD6', '#3E9E9B', '#E0795F', '#5E9A45', '#D9A441', '#D6609A', '#6A7A99']
export const NEUTRAL = '#6A7A99'
// Older versions stored colour ids ('blue', …) — map them to the new hex palette.
const LEGACY = { blue: '#3F7BE0', purple: '#8B6FD6', teal: '#3E9E9B', coral: '#E0795F', green: '#5E9A45', gold: '#D9A441', pink: '#D6609A', gray: '#6A7A99', grey: '#6A7A99', red: '#E0795F', orange: '#D9A441', sage: '#5E9A45', violet: '#8B6FD6' }
export const listHex = (c) => (typeof c === 'string' && c.startsWith('#') ? c : LEGACY[c] || LIST_COLORS[0])
export const entryColor = (e, lists) => { const l = (lists || []).find((x) => x.id === e.listId); return l ? listHex(l.color) : e.type === 'password' ? '#3E9E9B' : '#5E9A45' }

export function greetingFor(d = new Date()) {
  const h = d.getHours()
  return h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : h < 21 ? 'Good evening' : 'Good night'
}
export const fmtDate = (t, opts = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) => new Date(t).toLocaleDateString('en-US', opts)
export const fmtDateTime = (t) => new Date(t).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })
export const fmtTime = (t) => new Date(t).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })
const pad = (n) => String(n).padStart(2, '0')
export const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }
export const fmtDue = (s) => { const [, m, d] = s.split('-').map(Number); return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1] + ' ' + d }
export const plural = (n, w) => `${n} ${n === 1 ? w : w === 'entry' ? 'entries' : w + 's'}`
