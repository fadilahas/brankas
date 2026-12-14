// Desktop sidebar (To Do-style list pane) + mobile bottom tab bar.
import { useVault } from '../context/VaultContext'
import { NAV, SECTIONS } from '../theme'
import { Icon } from './Icons'
import { SearchInput } from './Layout'

const ICON_TINT = {
  home: 'text-[#0078D4] dark:text-[#4BA0E8]',
  notes: 'text-[#CA5010] dark:text-[#FF9F5A]',
  passwords: 'text-[#038387] dark:text-[#2ED3C4]',
  settings: 'text-[#8764B8] dark:text-[#B9A1E0]'
}
const BAR = { home: 'bg-[#0078D4]', notes: 'bg-[#CA5010]', passwords: 'bg-[#038387]', settings: 'bg-[#8764B8]' }

export function Sidebar({ page, setPage, query, setQuery }) {
  const { entries, lock } = useVault()
  const counts = { home: entries.filter((e) => e.favorite).length, notes: entries.filter((e) => e.type === 'note').length, passwords: entries.filter((e) => e.type === 'password').length }
  return (
    <aside className="hidden w-[280px] shrink-0 flex-col border-r border-[#EDEBE9] bg-[#FAF9F8] dark:border-[#3B3A39] dark:bg-[#292827] md:flex">
      <div className="flex items-center gap-3 px-4 pb-3 pt-5">
        <img src="/favicon.svg" alt="" className="h-10 w-10 rounded-xl shadow-fluent" />
        <div className="min-w-0">
          <p className="font-semibold leading-tight">Brankas</p>
          <p className="flex items-center gap-1 text-xs text-[#107C10] dark:text-[#54B054]"><Icon name="shield" className="h-3 w-3" />Vault unlocked</p>
        </div>
      </div>
      <div className="px-3 pb-3"><SearchInput query={query} setQuery={setQuery} dark /></div>
      <nav className="flex-1 space-y-0.5 px-2" aria-label="Main">
        {NAV.map((k, i) => (
          <div key={k}>
            {i === 3 && <hr className="mx-2 my-2 border-[#EDEBE9] dark:border-[#3B3A39]" />}
            <button onClick={() => { setPage(k); setQuery('') }} aria-current={page === k && !query ? 'page' : undefined}
              className={`relative flex h-10 w-full items-center gap-3 rounded-md px-3 text-left text-sm transition ${page === k && !query ? 'bg-[#EDEBE9] font-semibold dark:bg-[#3B3A39]' : 'hover:bg-[#F3F2F1] dark:hover:bg-[#323130]'}`}>
              {page === k && !query && <span className={`absolute left-0 top-2 h-6 w-[3px] rounded-full ${BAR[k]}`} />}
              <Icon name={SECTIONS[k].icon} className={`h-5 w-5 ${ICON_TINT[k]}`} />
              <span className="flex-1">{SECTIONS[k].label}</span>
              {counts[k] > 0 && <span className="text-xs text-[#605E5C] dark:text-[#A19F9D]">{counts[k]}</span>}
            </button>
          </div>
        ))}
      </nav>
      <button onClick={lock} className="m-3 flex h-10 items-center justify-center gap-2 rounded-md border border-[#C8C6C4] text-sm font-semibold hover:bg-[#F3F2F1] dark:border-[#484644] dark:hover:bg-[#323130]">
        <Icon name="lock" className="h-4 w-4" />Lock vault
      </button>
    </aside>
  )
}

export function BottomNav({ page, setPage, setQuery }) {
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t border-[#EDEBE9] bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg dark:border-[#3B3A39] dark:bg-[#292827]/90 md:hidden">
      <div className="grid grid-cols-4">
        {NAV.map((k) => {
          const on = page === k
          return (
            <button key={k} onClick={() => { setPage(k); setQuery('') }} aria-current={on ? 'page' : undefined} className="flex h-[60px] flex-col items-center justify-center gap-1">
              <span className={`grid h-8 w-14 place-items-center rounded-full transition ${on ? `${SECTIONS[k].soft}` : ''}`}>
                <Icon name={SECTIONS[k].icon} className={`h-[22px] w-[22px] ${on ? ICON_TINT[k] : 'text-[#605E5C] dark:text-[#A19F9D]'}`} strokeWidth={on ? 2 : 1.6} />
              </span>
              <span className={`text-[11px] ${on ? `font-semibold ${ICON_TINT[k]}` : 'text-[#605E5C] dark:text-[#A19F9D]'}`}>{SECTIONS[k].label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
