// Colours, greetings and tint helpers.
// Section colours: Favourites red→yellow · Notes yellow→green · Passwords green→blue (tiles use the gradients).
export const SECTIONS = {
  home: { label: 'Home', icon: 'home', color: { light: '#0078D4', dark: '#4BA0E8' }, grad: 'bg-gradient-to-br from-[#0078D4] via-[#4F6BED] to-[#8661C5]', btn: 'bg-[#0078D4] hover:bg-[#106EBE]' },
  favourites: { label: 'Favourites', icon: 'star', color: { light: '#E8590C', dark: '#FF7A45' }, grad: 'bg-gradient-to-br from-[#E81123] to-[#FFB900]', btn: 'bg-[#E8590C] hover:bg-[#C94A08]' },
  notes: { label: 'Notes', icon: 'note', color: { light: '#8DA80B', dark: '#C6DD3B' }, grad: 'bg-gradient-to-br from-[#FFB900] to-[#107C10]', btn: 'bg-[#6F8F0B] hover:bg-[#5C7809]' },
  passwords: { label: 'Passwords', icon: 'lock', color: { light: '#0A8F7C', dark: '#3FD0B0' }, grad: 'bg-gradient-to-br from-[#107C10] to-[#0078D4]', btn: 'bg-[#0A8F7C] hover:bg-[#087565]' },
  lists: { label: 'Lists', icon: 'list', color: { light: '#8764B8', dark: '#B79CFF' }, grad: 'bg-gradient-to-br from-[#5C2D91] to-[#E3008C]', btn: 'bg-[#8764B8] hover:bg-[#6F4FA0]' }
}
export const NAV = ['home', 'favourites', 'notes', 'passwords'] // desktop sidebar
export const TABS = ['favourites', 'notes', 'home', 'passwords', 'lists'] // phone bottom bar (Home in the centre)
export const sectionColor = (k, dark) => SECTIONS[k].color[dark ? 'dark' : 'light']
export const typeSection = (type) => SECTIONS[type === 'password' ? 'passwords' : 'notes']

// User-defined list colours (a darker tone for light mode, a brighter one for dark mode).
export const LIST_COLORS = [
  { id: 'blue', light: '#0078D4', dark: '#3AA0FF' }, { id: 'pink', light: '#E3008C', dark: '#FF4FB8' },
  { id: 'green', light: '#107C10', dark: '#3DDC84' }, { id: 'purple', light: '#8764B8', dark: '#B79CFF' },
  { id: 'orange', light: '#CA5010', dark: '#FF9F5A' }, { id: 'red', light: '#C50F1F', dark: '#FF6B7A' },
  { id: 'teal', light: '#038387', dark: '#2ED3C4' }, { id: 'gray', light: '#605E5C', dark: '#C8C6C4' }
]
export const listColor = (id, dark) => { const c = LIST_COLORS.find((x) => x.id === id) || LIST_COLORS[0]; return dark ? c.dark : c.light }

// Light mode: the right pane is tinted with the colour of the open page (Home blue, Favourites orange, …, a list = its colour).
const PANE = { home: '#5B6FC4', favourites: '#D9622B', notes: '#7E9A00', passwords: '#16803C', lists: '#6B5BC4' }
export const shade = (hex, k) => { // k>0 mixes with white, k<0 with black
  const n = parseInt(hex.slice(1), 16), t = k < 0 ? 0 : 255, p = Math.abs(k)
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (t - v) * p))
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('')
}
export const paneColor = (page, lists = []) => {
  const l = page.startsWith('list:') && lists.find((x) => x.id === page.slice(5))
  return l ? shade(listColor(l.color, false), -0.2) : PANE[page] || PANE.home
}
export const accentColor = (page, lists = [], dark = true) => {
  const l = page.startsWith('list:') && lists.find((x) => x.id === page.slice(5))
  return l ? listColor(l.color, dark) : sectionColor(SECTIONS[page] ? page : 'home', dark)
}
// (legacy tint helpers, no longer used by the UI)
// Transparency setting → block tint. alpha = (100 - transparency)/100; default 90% transparency = 10% tint.
export const hexA = (hex, a) => hex + Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, '0')
export const rowTint = (hex, alpha) => hexA(hex, Math.min(0.5, alpha))
export const neutralTint = (dark, alpha) => `rgba(${dark ? '255,255,255' : '0,0,0'},${Math.min(0.25, alpha)})`

export function greetingFor(d = new Date()) {
  const h = d.getHours()
  return h >= 5 && h < 11 ? 'Good Morning' : h >= 11 && h < 15 ? 'Good Afternoon' : h >= 15 && h < 19 ? 'Good Evening' : 'Good Night'
}
export const fmtDate = (t, opts = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) => new Date(t).toLocaleDateString('en-US', opts)
export const fmtDateTime = (t) => new Date(t).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })
export const CREDIT = 'Aplikasi Brankas by Fadhillah Andi Sudibyo™ 2026'
