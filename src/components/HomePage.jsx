/** HomePage — greeting (Good Night <name>) + full date, tiles, Quick access (favourites) and Recently updated. */
import { useEffect, useMemo, useState } from 'react'
import { useVault } from '../context/VaultContext'
import { usePrefs } from '../context/PrefsContext'
import { SECTIONS, fmtDate, greetingFor, sectionColor } from '../theme'
import { Icon } from './Icons'
import { AddBar, Body, EmptyState, EntrySection, PageHeader, SearchInput } from './Layout'
import { SearchResults, searchPill } from './SearchPage'

// Same surface as an entry card (white / dark grey); number + label are coloured. Wraps to extra rows at large text sizes.
function StatTile({ label, value, color, onClick }) {
  return (
    <button onClick={onClick} style={{ color }} className="flex min-w-[7.5rem] flex-1 basis-[7.5rem] items-baseline gap-2.5 rounded-[18px] bg-white px-4 py-3 text-left shadow-[0_1px_0_rgba(0,0,0,.08)] transition hover:brightness-95 dark:bg-[#1C1C1E] dark:shadow-none dark:hover:brightness-125">
      <span className="text-[1.625rem] leading-none">{value}</span>
      <span className="min-w-0 break-words text-sm">{label}</span>
    </button>
  )
}

export default function HomePage({ onOpen, onNew, setPage, query, setQuery }) {
  const { entries } = useVault()
  const { displayName, dark } = usePrefs()
  const [now, setNow] = useState(() => new Date())
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 60_000); return () => clearInterval(t) }, [])

  const favs = useMemo(() => entries.filter((e) => e.favorite).sort((a, b) => a.title.localeCompare(b.title)), [entries])
  const recent = useMemo(() => [...entries].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 5), [entries])
  const notes = entries.filter((e) => e.type === 'note').length

  return (
    <>
      <PageHeader title={`${greetingFor(now)} ${displayName}`} subtitle={query.trim() ? searchPill(query) : fmtDate(now)} query={query} setQuery={setQuery} noSearchIcon />
      <Body>
        <div className="mb-4"><SearchInput query={query} setQuery={setQuery} big /></div>
        {query.trim() ? <SearchResults query={query} onOpen={onOpen} /> : <>
        <div className="mb-5 flex flex-wrap gap-2.5">
          <StatTile label="Favourites" value={favs.length} color={sectionColor('favourites', dark)} onClick={() => setPage('favourites')} />
          <StatTile label="Notes" value={notes} color={sectionColor('notes', dark)} onClick={() => setPage('notes')} />
          <StatTile label="Passwords" value={entries.length - notes} color={sectionColor('passwords', dark)} onClick={() => setPage('passwords')} />
        </div>
        <EntrySection title="Quick access" icon="star" color={sectionColor('favourites', dark)} entries={favs} onOpen={onOpen}>
          <div className="rounded-[18px] bg-white/15 px-4 py-5 text-center text-sm text-white/90 dark:bg-[#1C1C1E] dark:text-[#A19F9D]">
            Tap the <Icon name="star" className="inline h-4 w-4 text-[#FFB900]" /> on any entry to pin it here.
          </div>
        </EntrySection>
        {entries.length ? (
          <EntrySection title="Recently updated" icon="timer" color={sectionColor('home', dark)} entries={recent} onOpen={onOpen} />
        ) : (
          <EmptyState icon="shield" grad={SECTIONS.home.grad} title="Your vault is empty" text="Add your first note or password. Everything is encrypted on this device before it is saved." />
        )}
        </>}
      </Body>
      <AddBar label="Add an entry" accent={SECTIONS.home} onClick={() => onNew({ type: 'note' })} />
    </>
  )
}
