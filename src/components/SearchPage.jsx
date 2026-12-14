// Search across decrypted (in-RAM) entries: title, username and note text. Password values are never searched.
import { useMemo } from 'react'
import { useVault } from '../context/VaultContext'
import { SECTIONS } from '../theme'
import { Body, EmptyState, EntrySection, PageHeader } from './Layout'

export default function SearchPage({ query, setQuery, onOpen }) {
  const { entries } = useVault()
  const q = query.trim().toLowerCase()
  const hits = useMemo(() => entries.filter((e) => [e.title, e.username, e.content].some((v) => v && v.toLowerCase().includes(q))).sort((a, b) => b.updatedAt - a.updatedAt), [entries, q])
  const notes = hits.filter((e) => e.type === 'note')
  const pws = hits.filter((e) => e.type === 'password')
  return (
    <>
      <PageHeader grad={SECTIONS.home.grad} decor="search" title="Search" subtitle={`Results for “${query.trim()}”`} query={query} setQuery={setQuery} forceSearch />
      <Body>
        {hits.length ? (
          <>
            {pws.length > 0 && <EntrySection title="Passwords" icon="lock" color={SECTIONS.passwords.text} entries={pws} onOpen={onOpen} />}
            {notes.length > 0 && <EntrySection title="Notes" icon="note" color={SECTIONS.notes.text} entries={notes} onOpen={onOpen} />}
          </>
        ) : (
          <EmptyState icon="search" iconCls="bg-[#DEECF9] text-[#0078D4] dark:bg-[#0078D4]/20" title="No matches" text="Try a different title, username or word from a note." />
        )}
      </Body>
    </>
  )
}
