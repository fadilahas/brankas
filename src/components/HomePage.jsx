/**
 * HomePage — the "My Day" equivalent: time-aware gradient greeting header,
 * Click-to-Sync button (top-right), colourful stat tiles, Quick access (favourites) and Recent.
 */
import { useEffect, useMemo, useState } from 'react'
import { useVault } from '../context/VaultContext'
import { useToast } from '../context/ToastContext'
import { SECTIONS, dayMood, fmtDate } from '../theme'
import { Icon } from './Icons'
import { AddBar, Body, EmptyState, EntrySection, HeaderAction, PageHeader } from './Layout'

function StatTile({ label, value, icon, cls, onClick }) {
  return (
    <button onClick={onClick} className={`flex min-w-0 flex-1 flex-col items-start gap-2 rounded-xl p-3 text-left sm:flex-row sm:items-center sm:gap-3 text-white shadow-fluent2 transition hover:-translate-y-0.5 hover:shadow-fluent3 ${cls}`}>
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/25"><Icon name={icon} className="h-[18px] w-[18px]" filled={icon === 'star'} /></span>
      <span className="min-w-0">
        <span className="block text-xl font-bold leading-none">{value}</span>
        <span className="mt-1 block truncate text-xs font-medium text-white/90">{label}</span>
      </span>
    </button>
  )
}

export default function HomePage({ onOpen, onNew, setPage, query, setQuery }) {
  const { entries, backup, lock, settings } = useVault()
  const toast = useToast()
  const [syncing, setSyncing] = useState(false)
  const [now, setNow] = useState(() => new Date())
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 60_000); return () => clearInterval(t) }, [])
  const mood = dayMood(now)

  const favs = useMemo(() => entries.filter((e) => e.favorite).sort((a, b) => a.title.localeCompare(b.title)), [entries])
  const recent = useMemo(() => [...entries].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 5), [entries])
  const notes = entries.filter((e) => e.type === 'note').length

  // Click-to-Sync: ciphertext from IndexedDB → re-encrypted bundle → POST to Apps Script.
  const sync = async () => {
    if (syncing) return
    if (!settings.syncUrl || !settings.syncToken) {
      toast('Set up Google Sheets sync first', 'info')
      return setPage('settings')
    }
    setSyncing(true)
    try {
      await backup()
      toast('Backup to Google Sheet successful!', 'success')
    } catch (e) {
      toast(`Backup failed: ${e.message}`, 'error', 5000)
    } finally {
      setSyncing(false)
    }
  }

  return (
    <>
      <PageHeader grad={mood.grad} decor={mood.icon} title={`${mood.greet}`} subtitle={fmtDate(now, { weekday: 'long', month: 'long', day: 'numeric' })} query={query} setQuery={setQuery}
        actions={<>
          <HeaderAction icon="sync" label={syncing ? 'Backing up…' : 'Back up to Google Sheet'} onClick={sync} spin={syncing} disabled={syncing} />
          <HeaderAction icon="lock" label="Lock now" onClick={lock} />
        </>}>
        {settings.lastBackupAt && <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-1 text-xs font-medium"><Icon name="checkCircle" className="h-3.5 w-3.5" />Last backup {fmtDate(settings.lastBackupAt, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</p>}
      </PageHeader>

      <Body>
        <div className="mb-6 flex gap-2.5">
          <StatTile label="Favourites" value={favs.length} icon="star" cls="bg-gradient-to-br from-[#C19C00] to-[#FFB900]" onClick={() => document.getElementById('quick')?.scrollIntoView({ behavior: 'smooth' })} />
          <StatTile label="Notes" value={notes} icon="note" cls={SECTIONS.notes.grad} onClick={() => setPage('notes')} />
          <StatTile label="Passwords" value={entries.length - notes} icon="lock" cls={SECTIONS.passwords.grad} onClick={() => setPage('passwords')} />
        </div>

        <div id="quick">
          <EntrySection title="Quick access" icon="star" color="text-[#C19C00] dark:text-[#FFD335]" entries={favs} onOpen={onOpen}>
            <div className="rounded-lg border border-dashed border-[#FFB900]/60 bg-[#FFF9E5] px-4 py-5 text-center text-sm text-[#605E5C] dark:bg-[#FFB900]/10 dark:text-[#C8C6C4]">
              Tap the <Icon name="star" className="inline h-4 w-4 text-[#FFB900]" /> on any entry to pin it here.
            </div>
          </EntrySection>
        </div>

        {entries.length ? (
          <EntrySection title="Recently updated" icon="timer" color={SECTIONS.home.text} entries={recent} onOpen={onOpen} />
        ) : (
          <EmptyState icon="shield" iconCls={`${SECTIONS.home.grad} text-white`} title="Your vault is empty" text="Add your first note or password. Everything is encrypted on this device before it is saved." />
        )}
      </Body>
      <AddBar label="Add an entry" accent={SECTIONS.home} onClick={() => onNew('note')} />
    </>
  )
}
