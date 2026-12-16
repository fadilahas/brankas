/** HomePage — greeting (Good Night <name>) + full date, tiles, Quick access (favourites) and Recently updated. */
import { useEffect, useMemo, useState } from 'react'
import { useVault } from '../context/VaultContext'
import { usePrefs } from '../context/PrefsContext'
import { SECTIONS, fmtDate, greetingFor, sectionColor } from '../theme'
import { Icon } from './Icons'
import { AddBar, Body, EmptyState, EntrySection, PageHeader } from './Layout'

function StatTile({ label, value, icon, grad, onClick }) {
  return (
    <button onClick={onClick} className={`flex min-w-0 flex-1 flex-col items-start gap-2 rounded-xl p-3 text-left text-white shadow-fluent2 transition [text-shadow:0_1px_2px_rgba(0,0,0,.3)] hover:-translate-y-0.5 hover:shadow-fluent3 sm:flex-row sm:items-center sm:gap-3 ${grad}`}>
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/25"><Icon name={icon} className="h-[18px] w-[18px]" filled={icon === 'star'} /></span>
      <span className="min-w-0">
        <span className="block text-xl leading-none">{value}</span>
        <span className="mt-1 block truncate text-xs">{label}</span>
      </span>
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
      <PageHeader title={`${greetingFor(now)} ${displayName}`} subtitle={fmtDate(now)} query={query} setQuery={setQuery} />
      <Body>
        <div className="mb-5 flex gap-2.5">
          <StatTile label="Favourites" value={favs.length} icon="star" grad={SECTIONS.favourites.grad} onClick={() => setPage('favourites')} />
          <StatTile label="Notes" value={notes} icon="note" grad={SECTIONS.notes.grad} onClick={() => setPage('notes')} />
          <StatTile label="Passwords" value={entries.length - notes} icon="lock" grad={SECTIONS.passwords.grad} onClick={() => setPage('passwords')} />
        </div>
        <EntrySection title="Quick access" icon="star" color={sectionColor('favourites', dark)} entries={favs} onOpen={onOpen}>
          <div className="rounded-lg border border-dashed border-black/25 px-4 py-5 text-center text-sm text-[#605E5C] dark:border-white/25 dark:text-[#A19F9D]">
            Tap the <Icon name="star" className="inline h-4 w-4 text-[#FFB900]" /> on any entry to pin it here.
          </div>
        </EntrySection>
        {entries.length ? (
          <EntrySection title="Recently updated" icon="timer" color={sectionColor('home', dark)} entries={recent} onOpen={onOpen} />
        ) : (
          <EmptyState icon="shield" grad={SECTIONS.home.grad} title="Your vault is empty" text="Add your first note or password. Everything is encrypted on this device before it is saved." />
        )}
      </Body>
      <AddBar label="Add an entry" accent={SECTIONS.home} onClick={() => onNew({ type: 'note' })} />
    </>
  )
}
