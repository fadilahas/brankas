// Favourites / Notes / Passwords pages and a single user list (page = 'list:<id>').
import { useMemo } from 'react'
import { useVault } from '../context/VaultContext'
import { usePrefs } from '../context/PrefsContext'
import { SECTIONS, listColor, sectionColor } from '../theme'
import { AddBar, Body, EmptyState, EntrySection, HeaderAction, PageHeader } from './Layout'

export default function ListPage({ kind, onOpen, onNew, onEditList, query, setQuery }) {
  const { entries, settings } = useVault()
  const { dark } = usePrefs()
  const userList = kind.startsWith('list:') ? (settings.lists || []).find((l) => l.id === kind.slice(5)) : null
  const sec = userList ? SECTIONS.lists : SECTIONS[kind]
  const title = userList ? userList.name : sec.label
  const accent = userList ? listColor(userList.color, dark) : sectionColor(kind, dark)

  const list = useMemo(() => {
    const f = kind === 'favourites' ? (e) => e.favorite : kind === 'notes' ? (e) => e.type === 'note' : kind === 'passwords' ? (e) => e.type === 'password' : (e) => e.listId === userList?.id
    return entries.filter(f).sort((a, b) => (b.favorite - a.favorite) || a.title.localeCompare(b.title))
  }, [entries, kind, userList])

  const init = kind === 'passwords' ? { type: 'password' } : kind === 'favourites' ? { type: 'note', favorite: true } : userList ? { type: 'note', listId: userList.id } : { type: 'note' }
  const noun = kind === 'passwords' ? 'password' : kind === 'notes' ? 'note' : 'entry'

  return (
    <>
      <PageHeader title={title} subtitle={`${list.length} ${list.length === 1 ? noun : noun === 'entry' ? 'entries' : noun + 's'} · encrypted`} query={query} setQuery={setQuery}
        actions={userList && <HeaderAction icon="edit" label="Edit list" onClick={() => onEditList(userList)} />} />
      <Body>
        {list.length ? <EntrySection color={accent} entries={list} onOpen={onOpen} /> : (
          <EmptyState icon={sec.icon} grad={sec.grad} title={`No ${title.toLowerCase()} yet`}
            text={kind === 'passwords' ? 'Save logins securely. Passwords stay hidden until you peek or copy them.' : kind === 'favourites' ? 'Tap the star on any entry to pin it here.' : userList ? 'Add an entry here, or choose this list inside any entry.' : 'Write private notes — they are encrypted before touching storage.'} />
        )}
      </Body>
      <AddBar label={kind === 'passwords' ? 'Add a password' : kind === 'notes' ? 'Add a note' : 'Add an entry'} accent={sec} onClick={() => onNew(init)} />
    </>
  )
}
