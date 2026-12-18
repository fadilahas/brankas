// Desktop/tablet sidebar (brand opens Settings · AIO Search · Home/Favourites/Notes/Passwords · Lists · New list)
// + phone bottom bar (Favourites · Notes · HOME (centre, larger) · Passwords · Lists).
import { useVault } from '../context/VaultContext'
import { usePrefs } from '../context/PrefsContext'
import { NAV, SECTIONS, TABS, hexA, listColor, sectionColor } from '../theme'
import { Icon } from './Icons'
import { SearchInput } from './Layout'

export function Sidebar({ page, setPage, query, setQuery, onNewList, onSettings }) {
  const { entries, settings } = useVault()
  const { dark } = usePrefs()
  const lists = settings.lists || []
  const counts = { favourites: entries.filter((e) => e.favorite).length, notes: entries.filter((e) => e.type === 'note').length, passwords: entries.filter((e) => e.type === 'password').length }
  const go = (p) => { setPage(p); setQuery('') }
  const active = (p) => page === p && !query

  const Item = ({ k, children, color, n, label, icon, fill }) => (
    <button onClick={() => go(k)} aria-current={active(k) ? 'page' : undefined}
      className={`relative flex h-10 w-full items-center gap-3 rounded-md px-3 text-left text-sm transition ${active(k) ? 'bg-black/5 dark:bg-white/10' : 'hover:bg-black/[.03] dark:hover:bg-white/5'}`}>
      {active(k) && <span className="absolute left-0 top-2 h-6 w-[3px] rounded-full" style={{ background: color }} />}
      <span style={{ color }}><Icon name={icon} className="h-5 w-5" filled={fill} /></span>
      <span className={`flex-1 truncate ${children ? 'font-mono font-normal' : ''}`}>{label}</span>
      {n > 0 && <span className="text-xs text-[#605E5C] dark:text-[#A19F9D]">{n}</span>}
    </button>
  )

  return (
    <aside className="hidden w-[280px] shrink-0 flex-col border-r border-[#E1DFDD] bg-white dark:border-[#2B2A29] dark:bg-black md:flex">
      {/* Logo + "Brankas" — just the brand (no outline, no subtitle). Click = Settings. */}
      <button onClick={onSettings} aria-label="Open settings" className="m-2 mb-1 mt-3 flex items-center gap-3 rounded-lg px-2 py-2 text-left transition hover:bg-black/[.04] dark:hover:bg-white/5">
        <img src="/favicon.svg" alt="" className="h-11 w-11 rounded-xl" />
        <span className="block"><span className="block text-[1.625rem] leading-none">Brankas</span><span className="mt-1 block text-[0.6875rem] font-normal text-[#605E5C] dark:text-[#A19F9D]">made by fadilahas</span></span>
      </button>
      <div className="px-3 pb-3 pt-1"><SearchInput query={query} setQuery={setQuery} /></div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-2" aria-label="Main">
        {NAV.map((k) => <Item key={k} k={k} label={SECTIONS[k].label} icon={SECTIONS[k].icon} color={sectionColor(k, dark)} n={counts[k]} fill={false} />)}
        <hr className="mx-2 my-2 border-[#E1DFDD] dark:border-[#2B2A29]" />
        <p className="px-3 pb-1 text-[0.6875rem] uppercase tracking-wider text-[#605E5C] dark:text-[#A19F9D]">Lists</p>
        {lists.map((l) => <Item key={l.id} k={'list:' + l.id} label={l.name} icon="list" color={listColor(l.color, dark)} n={entries.filter((e) => e.listId === l.id).length}>mono</Item>)}
      </nav>
      <div className="p-2">
        <button onClick={onNewList} className="flex h-10 w-full items-center gap-3 rounded-md px-3 text-sm text-[#0078D4] transition hover:bg-black/[.04] dark:text-[#4BA0E8] dark:hover:bg-white/5">
          <span className="grid h-6 w-6 place-items-center rounded-full bg-[#0078D4] text-white"><Icon name="plus" className="h-3.5 w-3.5" strokeWidth={2.4} /></span>New list
        </button>
      </div>
    </aside>
  )
}

export function BottomNav({ page, setPage, setQuery }) {
  const { dark } = usePrefs()
  const cur = page.startsWith('list:') ? 'lists' : page
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E1DFDD] bg-white pb-[env(safe-area-inset-bottom)] dark:border-[#2B2A29] dark:bg-black md:hidden">
      <div className="grid h-[62px] grid-cols-5 items-center">
        {TABS.map((k) => {
          const on = cur === k, c = sectionColor(k, dark)
          const go = () => { setPage(k); setQuery('') }
          if (k === 'home') return (
            // Home: centred in the bar, a little larger, only slightly raised (no label)
            <button key={k} onClick={go} aria-label="Home" aria-current={on ? 'page' : undefined} className="flex justify-center">
              <span className={`-mt-3 grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-[#0078D4] via-[#4F6BED] to-[#8661C5] text-white transition active:scale-95 ${on ? 'shadow-[0_0_0_4px_#fff,0_4px_12px_rgba(0,0,0,.3)] dark:shadow-[0_0_0_4px_#000,0_4px_12px_rgba(0,0,0,.6)]' : 'shadow-[0_0_0_4px_#fff,0_4px_10px_rgba(0,0,0,.2)] dark:shadow-[0_0_0_4px_#000,0_4px_10px_rgba(0,0,0,.5)]'}`}>
                <Icon name="home" className="h-[27px] w-[27px]" strokeWidth={1.9} />
              </span>
            </button>
          )
          return (
            <button key={k} onClick={go} aria-current={on ? 'page' : undefined} className="flex h-full flex-col items-center justify-center gap-0.5" style={{ color: c }}>
              <span className="grid h-7 w-12 place-items-center rounded-full transition" style={{ background: on ? hexA(c, 0.16) : 'transparent' }}>
                <Icon name={SECTIONS[k].icon} className="h-[22px] w-[22px]" strokeWidth={on ? 2 : 1.6} />
              </span>
              <span className="text-[0.6875rem]">{SECTIONS[k].label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
