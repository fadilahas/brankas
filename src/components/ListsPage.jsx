// "Lists" tab (phone): all user lists with counts, plus New list.
import { useVault } from '../context/VaultContext'
import { usePrefs } from '../context/PrefsContext'
import { SECTIONS, listColor } from '../theme'
import { Icon } from './Icons'
import { AddBar, Body, EmptyState, PageHeader } from './Layout'

export default function ListsPage({ setPage, onNewList, query, setQuery }) {
  const { entries, settings } = useVault()
  const { dark } = usePrefs()
  const lists = settings.lists || []
  return (
    <>
      <PageHeader title="Lists" subtitle={`${lists.length} ${lists.length === 1 ? 'list' : 'lists'}`} query={query} setQuery={setQuery} />
      <Body>
        {lists.length ? (
          <ul className="space-y-2">
            {lists.map((l) => {
              const c = listColor(l.color, dark)
              return (
                <li key={l.id}>
                  <button onClick={() => setPage('list:' + l.id)} className="flex min-h-[60px] w-full items-center gap-3 rounded-[18px] bg-white px-3.5 py-2 text-left text-[#201F1E] shadow-[0_1px_0_rgba(0,0,0,.08)] dark:bg-[#1C1C1E] dark:text-white dark:shadow-none">
                    <span style={{ color: c }}><Icon name="list" className="h-6 w-6" /></span>
                    <span className="min-w-0 flex-1 break-words font-mono text-sm font-bold">{l.name}</span>
                    <span className="text-xs text-[#605E5C] dark:text-[#A19F9D]">{entries.filter((e) => e.listId === l.id).length}</span>
                    <Icon name="chevron" className="h-4 w-4 text-[#A19F9D]" />
                  </button>
                </li>
              )
            })}
          </ul>
        ) : <EmptyState icon="list" grad={SECTIONS.lists.grad} title="No lists yet" text="Group your entries — for example Work, Family or Bank — and pick a colour for each." />}
      </Body>
      <AddBar label="New list" accent={SECTIONS.lists} onClick={onNewList} />
    </>
  )
}
