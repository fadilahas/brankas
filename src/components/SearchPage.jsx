// AIO Search — always searches ALL decrypted (in-RAM) entries: title, username, note text and list name.
// Password values are never searched. The currently open page/list does not limit the results.
import { useMemo } from 'react'
import { useVault } from '../context/VaultContext'
import { usePrefs } from '../context/PrefsContext'
import { SECTIONS, sectionColor } from '../theme'
import { Icon } from './Icons'
import { Body, EmptyState, EntrySection, PageHeader } from './Layout'

export default function SearchPage({ query, setQuery, onOpen }) {
  const { entries, settings } = useVault()
  const { dark } = usePrefs()
  const q = query.trim().toLowerCase()
  const hits = useMemo(() => {
    const names = Object.fromEntries((settings.lists || []).map((l) => [l.id, l.name]))
    return entries.filter((e) => [e.title, e.username, e.content, names[e.listId]].some((v) => v && v.toLowerCase().includes(q))).sort((a, b) => b.updatedAt - a.updatedAt)
  }, [entries, settings.lists, q])
  const notes = hits.filter((e) => e.type === 'note')
  const pws = hits.filter((e) => e.type === 'password')
  return (
    <>
      <PageHeader title="Search" query={query} setQuery={setQuery} forceSearch
        subtitle={<span className="flex flex-wrap items-center gap-2">Results for “{query.trim()}” <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-xs text-white dark:bg-white/10"><Icon name="search" className="h-3 w-3" />All data, all lists</span></span>} />
      <Body>
        {hits.length ? (
          <>
            {pws.length > 0 && <EntrySection title="Passwords" icon="lock" color={sectionColor('passwords', dark)} entries={pws} onOpen={onOpen} />}
            {notes.length > 0 && <EntrySection title="Notes" icon="note" color={sectionColor('notes', dark)} entries={notes} onOpen={onOpen} />}
          </>
        ) : <EmptyState icon="search" grad={SECTIONS.home.grad} title="No matches" text="Try a different title, username, list or word from a note." />}
      </Body>
    </>
  )
}
