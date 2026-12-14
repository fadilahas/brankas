// Colorful visual hierarchy: each section owns a Fluent colour family
// (like Microsoft To Do's coloured lists). Class names are literal so Tailwind can see them.
export const SECTIONS = {
  home: {
    label: 'Home', icon: 'home',
    grad: 'bg-gradient-to-br from-[#0078D4] via-[#4F6BED] to-[#8661C5]',
    text: 'text-[#0078D4] dark:text-[#4BA0E8]', soft: 'bg-[#DEECF9] dark:bg-[#0078D4]/20', ring: 'focus:ring-[#0078D4]',
    btn: 'bg-[#0078D4] hover:bg-[#106EBE]'
  },
  notes: {
    label: 'Notes', icon: 'note',
    grad: 'bg-gradient-to-br from-[#CA5010] via-[#E8730C] to-[#FFB900]',
    text: 'text-[#CA5010] dark:text-[#FF9F5A]', soft: 'bg-[#FDF0E5] dark:bg-[#CA5010]/20', ring: 'focus:ring-[#CA5010]',
    btn: 'bg-[#CA5010] hover:bg-[#A9430D]'
  },
  passwords: {
    label: 'Passwords', icon: 'lock',
    grad: 'bg-gradient-to-br from-[#005B70] via-[#038387] to-[#00B294]',
    text: 'text-[#038387] dark:text-[#2ED3C4]', soft: 'bg-[#E0F5F3] dark:bg-[#038387]/20', ring: 'focus:ring-[#038387]',
    btn: 'bg-[#038387] hover:bg-[#026B6E]'
  },
  settings: {
    label: 'Settings', icon: 'settings',
    grad: 'bg-gradient-to-br from-[#5C2D91] via-[#8764B8] to-[#E3008C]',
    text: 'text-[#8764B8] dark:text-[#B9A1E0]', soft: 'bg-[#F1ECF8] dark:bg-[#8764B8]/20', ring: 'focus:ring-[#8764B8]',
    btn: 'bg-[#8764B8] hover:bg-[#6F4FA0]'
  }
}
export const NAV = ['home', 'notes', 'passwords', 'settings']
export const typeSection = (type) => SECTIONS[type === 'password' ? 'passwords' : 'notes']

/** Greeting + dynamic gradient by local time of day (the "My Day" header). */
export function dayMood(d = new Date()) {
  const h = d.getHours()
  if (h >= 5 && h < 11) return { greet: 'Good morning', icon: 'sun', grad: 'bg-gradient-to-br from-[#0078D4] via-[#5EA4F0] to-[#FFB46B]' }
  if (h >= 11 && h < 15) return { greet: 'Good afternoon', icon: 'cloud', grad: 'bg-gradient-to-br from-[#0078D4] via-[#4F6BED] to-[#8661C5]' }
  if (h >= 15 && h < 19) return { greet: 'Good evening', icon: 'sunset', grad: 'bg-gradient-to-br from-[#4F6BED] via-[#C239B3] to-[#FF8C5A]' }
  return { greet: 'Good night', icon: 'moon', grad: 'bg-gradient-to-br from-[#1B1A55] via-[#4F3E9E] to-[#8661C5]' }
}

export const fmtDate = (t, opts = { weekday: 'short', month: 'short', day: 'numeric' }) => new Date(t).toLocaleDateString('en-US', opts)
export const fmtDateTime = (t) => new Date(t).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })
