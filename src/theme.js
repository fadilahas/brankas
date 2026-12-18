// Colours, greetings and tint helpers.
// Soft, flat section colours (no gradients): Home blue · Favourites coral · Notes sage · Passwords tosca · Lists lilac.
export const SECTIONS = {
  home: { label: 'Home', icon: 'home', color: { light: '#6C86D6', dark: '#8FA2F0' }, grad: 'bg-[#6C86D6]', btn: 'bg-[#6C86D6] hover:bg-[#5873C4]' },
  favourites: { label: 'Favourites', icon: 'star', color: { light: '#E0795F', dark: '#F0987F' }, grad: 'bg-[#E0795F]', btn: 'bg-[#E0795F] hover:bg-[#CC664C]' },
  notes: { label: 'Notes', icon: 'note', color: { light: '#7FA866', dark: '#A3C98A' }, grad: 'bg-[#7FA866]', btn: 'bg-[#7FA866] hover:bg-[#6C9553]' },
  passwords: { label: 'Passwords', icon: 'lock', color: { light: '#3E9E9B', dark: '#6FC9C5' }, grad: 'bg-[#3E9E9B]', btn: 'bg-[#3E9E9B] hover:bg-[#2F8C89]' },
  lists: { label: 'Lists', icon: 'list', color: { light: '#9378CC', dark: '#B5A0E6' }, grad: 'bg-[#9378CC]', btn: 'bg-[#9378CC] hover:bg-[#8065BA]' }
}
export const NAV = ['home', 'favourites', 'notes', 'passwords'] // desktop sidebar
export const TABS = ['favourites', 'notes', 'home', 'passwords', 'lists'] // phone bottom bar (Home in the centre)
export const sectionColor = (k, dark) => SECTIONS[k].color[dark ? 'dark' : 'light']
export const typeSection = (type) => SECTIONS[type === 'password' ? 'passwords' : 'notes']

// User-defined list colours (a darker tone for light mode, a brighter one for dark mode).
export const LIST_COLORS = [
  { id: 'blue', light: '#6C86D6', dark: '#8FA2F0' }, { id: 'coral', light: '#E0795F', dark: '#F0987F' },
  { id: 'tosca', light: '#3E9E9B', dark: '#6FC9C5' }, { id: 'sage', light: '#7FA866', dark: '#A3C98A' },
  { id: 'lilac', light: '#9378CC', dark: '#B5A0E6' }, { id: 'rose', light: '#D9779F', dark: '#EA9BBB' },
  { id: 'amber', light: '#D9A441', dark: '#EBC070' }, { id: 'slate', light: '#7C8794', dark: '#A9B2BD' }
]
// Colour ids saved by earlier versions map onto their soft replacements (existing lists keep working).
const LEGACY = { pink: 'rose', green: 'sage', purple: 'lilac', orange: 'coral', red: 'amber', teal: 'tosca', gray: 'slate' }
export const listColor = (id, dark) => { const c = LIST_COLORS.find((x) => x.id === (LEGACY[id] || id)) || LIST_COLORS[0]; return dark ? c.dark : c.light }
export const normColorId = (id) => LEGACY[id] || id

// Light mode: the right pane is tinted with the colour of the open page (Home blue, Favourites orange, …, a list = its colour).
const PANE = { home: '#6C86D6', favourites: '#E0795F', notes: '#7FA866', passwords: '#3E9E9B', lists: '#9378CC' }
export const shade = (hex, k) => { // k>0 mixes with white, k<0 with black
  const n = parseInt(hex.slice(1), 16), t = k < 0 ? 0 : 255, p = Math.abs(k)
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (t - v) * p))
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('')
}
export const paneColor = (page, lists = []) => {
  const l = page.startsWith('list:') && lists.find((x) => x.id === page.slice(5))
  return l ? listColor(l.color, false) : PANE[page] || PANE.home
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
