// Notes / Passwords list pages — each with its own colour family.
import { useMemo } from 'react'
import { useVault } from '../context/VaultContext'
import { SECTIONS } from '../theme'
import { AddBar, Body, EmptyState, EntrySection, HeaderAction, PageHeader } from './Layout'

export default function ListPage({ kind, onOpen, onNew, query, setQuery }) {
  const { entries, lock } = useVault()
  const s = SECTIONS[kind]
  const type = kind === 'passwords' ? 'password' : 'note'
  const list = useMemo(() => entries.filter((e) => e.type === type).sort((a, b) => (b.favorite - a.favorite) || a.title.localeCompare(b.title)), [entries, type])
  const favs = list.filter((e) => e.favorite)
  const rest = list.filter((e) => !e.favorite)

  return (
    <>
      <PageHeader grad={s.grad} decor={s.icon} title={s.label} subtitle={`${list.length} ${list.length === 1 ? type : type + 's'} · encrypted`} query={query} setQuery={setQuery}
        actions={<HeaderAction icon="lock" label="Lock now" onClick={lock} />} />
      <Body>
        {list.length ? (
          <>
            {favs.length > 0 && <EntrySection title="Favourites" icon="star" color="text-[#C19C00] dark:text-[#FFD335]" entries={favs} onOpen={onOpen} />}
            <EntrySection title={favs.length ? `All ${s.label.toLowerCase()}` : null} color={s.text} entries={rest} onOpen={onOpen} />
          </>
        ) : (
          <EmptyState icon={s.icon} iconCls={`${s.grad} text-white`} title={`No ${s.label.toLowerCase()} yet`}
            text={type === 'password' ? 'Save logins securely. Passwords stay hidden until you peek or copy them.' : 'Write private notes — they are encrypted before touching storage.'} />
        )}
      </Body>
      <AddBar label={type === 'password' ? 'Add a password' : 'Add a note'} accent={s} onClick={() => onNew(type)} />
    </>
  )
}
