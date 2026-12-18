// Create / edit / delete a list (name + colour). Deleting a list never deletes its entries.
import { useState } from 'react'
import { useVault } from '../context/VaultContext'
import { useToast } from '../context/ToastContext'
import { usePrefs } from '../context/PrefsContext'
import { LIST_COLORS, listColor, normColorId } from '../theme'
import { Icon } from './Icons'
import { Button, Field, Modal, inputCls } from './ui'

export default function ListModal({ list, onClose, onDeleted, onSaved }) {
  const { saveList, removeList, entries } = useVault()
  const toast = useToast()
  const { dark } = usePrefs()
  const [name, setName] = useState(list?.name || '')
  const [color, setColor] = useState(normColorId(list?.color || 'blue'))
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const count = list ? entries.filter((e) => e.listId === list.id).length : 0

  const save = async (e) => {
    e.preventDefault(); setBusy(true)
    try { const id = await saveList({ id: list?.id, name, color }); toast(list ? 'List updated' : 'List created', 'success'); onSaved?.(id); onClose() }
    catch (ex) { toast(ex.message, 'error') } finally { setBusy(false) }
  }
  const del = async () => { setBusy(true); try { await removeList(list.id); toast('List deleted', 'info'); onDeleted?.(); onClose() } catch (ex) { toast(ex.message, 'error') } finally { setBusy(false) } }

  return (
    <Modal open onClose={onClose} title={list ? 'Edit list' : 'New list'} icon="list" iconCls="bg-[#F1ECF8] text-[#9378CC] dark:bg-[#9378CC]/25 dark:text-[#B5A0E6]">
      <form onSubmit={save} className="space-y-4">
        <Field label="Name"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Work" maxLength={30} autoFocus autoComplete="off" /></Field>
        <div>
          <span className="mb-1.5 block text-[0.8125rem]">Colour</span>
          <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label="List colour">
            {LIST_COLORS.map((c) => (
              <button key={c.id} type="button" role="radio" aria-checked={color === c.id} aria-label={c.id} onClick={() => setColor(c.id)}
                className={`grid h-8 w-8 place-items-center rounded-full text-white transition ${color === c.id ? 'ring-2 ring-offset-2 ring-[#201F1E] dark:ring-white dark:ring-offset-[#1B1A19]' : ''}`} style={{ background: listColor(c.id, dark) }}>
                {color === c.id && <Icon name="checkCircle" className="h-4 w-4" strokeWidth={2.4} />}
              </button>
            ))}
          </div>
        </div>
        {confirm && <p className="rounded-md bg-[#FDE7E9] p-3 text-xs text-[#A80000] dark:bg-[#C50F1F]/20 dark:text-[#FF99A4]">Delete “{list.name}”? Its {count} {count === 1 ? 'entry' : 'entries'} will NOT be deleted — they simply won’t belong to a list.</p>}
        <div className="flex items-center gap-2">
          {list && (confirm
            ? <Button type="button" variant="danger" busy={busy} onClick={del}>Yes, delete</Button>
            : <Button type="button" variant="secondary" className="!text-[#C50F1F] dark:!text-[#FF99A4]" onClick={() => setConfirm(true)}><Icon name="trash" className="h-4 w-4" />Delete</Button>)}
          <span className="flex-1" />
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" busy={busy} color="bg-[#9378CC] hover:bg-[#8065BA]">Save</Button>
        </div>
      </form>
    </Modal>
  )
}
