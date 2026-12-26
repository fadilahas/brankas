import { useVault } from '../context/VaultContext'
import { useUI } from '../context/UIContext'
import { todayISO } from '../theme'
import Sheet, { SheetTitle } from './Sheet'
import EntryCard from './EntryCard'

/** Reminders: entries with a due date, soonest first (overdue are marked red). */
export default function BellSheet({ onClose }) {
  const { entries } = useVault()
  const ui = useUI()
  const due = entries.filter((e) => e.due).sort((a, b) => a.due.localeCompare(b.due))
  return (
    <Sheet onClose={onClose} label="Reminders">
      {(close) => (
        <>
          <SheetTitle>Reminders</SheetTitle>
          {due.length ? due.map((e, i) => <EntryCard key={e.id} e={e} i={i} onOpen={(x) => { close(); setTimeout(() => ui.openEntry(x), 230) }} />)
            : <div className="emp"><b>All caught up</b>No entries have a due date. Today is {todayISO()}.</div>}
        </>
      )}
    </Sheet>
  )
}
