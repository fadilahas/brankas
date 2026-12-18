// Month calendar popover for "Add Due Date" (no Today/Tomorrow shortcuts — pick a date, then Set).
import { useState } from 'react'
import { Icon } from './Icons'

const pad = (n) => String(n).padStart(2, '0')
export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const fromISO = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
export const fmtDue = (s, long) => fromISO(s).toLocaleDateString('en-US', long ? { weekday: 'short', month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric' })
export const isOverdue = (s) => s < toISO(new Date())

export default function DatePicker({ value, onSet, onClear, onClose }) {
  const today = new Date()
  const start = value ? fromISO(value) : today
  const [view, setView] = useState(new Date(start.getFullYear(), start.getMonth(), 1))
  const [sel, setSel] = useState(value || null)
  const first = new Date(view.getFullYear(), view.getMonth(), 1 - view.getDay()) // Sunday-first grid
  const cells = Array.from({ length: 42 }, (_, i) => new Date(first.getFullYear(), first.getMonth(), first.getDate() + i))
  const move = (n) => setView(new Date(view.getFullYear(), view.getMonth() + n, 1))
  return (
    <div role="dialog" aria-label="Pick a due date" className="mx-3 mb-2 rounded-[18px] bg-[#F7F7F7] p-2.5 shadow-fluent2 dark:bg-[#2A2A2D]">
      <div className="flex items-center justify-between px-1 pb-2">
        <button type="button" onClick={() => move(-1)} aria-label="Previous month" className="rounded-full p-1.5 hover:bg-black/5 dark:hover:bg-white/10"><Icon name="chevronL" className="h-5 w-5" /></button>
        <span className="text-[0.9375rem]">{view.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
        <button type="button" onClick={() => move(1)} aria-label="Next month" className="rounded-full p-1.5 hover:bg-black/5 dark:hover:bg-white/10"><Icon name="chevron" className="h-5 w-5" /></button>
      </div>
      <div className="grid grid-cols-7 text-center text-xs text-[#605E5C] dark:text-[#A19F9D]">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <span key={d} className="py-1.5">{d}</span>)}</div>
      <div className="grid grid-cols-7 gap-y-0.5 text-center text-[0.8125rem] font-normal">
        {cells.map((d) => {
          const iso = toISO(d), inMonth = d.getMonth() === view.getMonth(), isSel = iso === sel, isToday = iso === toISO(today)
          return (
            <button key={iso} type="button" onClick={() => setSel(iso)} aria-label={iso} aria-pressed={isSel}
              className={`mx-auto grid h-9 w-9 place-items-center rounded-full transition ${isSel ? 'bg-[#6C86D6] font-bold text-white' : isToday ? 'font-bold text-[#6C86D6] ring-1 ring-[#6C86D6] dark:text-[#8FA2F0]' : 'hover:bg-black/5 dark:hover:bg-white/10'} ${inMonth ? '' : 'opacity-35'}`}>{d.getDate()}</button>
          )
        })}
      </div>
      <div className="mt-2 flex items-center justify-between px-1">
        <button type="button" onClick={() => { onClear(); onClose() }} className="rounded-md px-2 py-1.5 text-sm text-[#605E5C] hover:bg-black/5 dark:text-[#A19F9D] dark:hover:bg-white/10">Clear</button>
        <div className="flex gap-1">
          <button type="button" onClick={onClose} className="rounded-md px-3 py-1.5 text-sm text-[#605E5C] hover:bg-black/5 dark:text-[#A19F9D] dark:hover:bg-white/10">Cancel</button>
          <button type="button" disabled={!sel} onClick={() => { onSet(sel); onClose() }} className="rounded-md px-3 py-1.5 text-sm text-[#6C86D6] hover:bg-black/5 disabled:opacity-40 dark:text-[#8FA2F0] dark:hover:bg-white/10">Set</button>
        </div>
      </div>
    </div>
  )
}
