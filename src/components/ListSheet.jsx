import { useState } from 'react'
import { useVault } from '../context/VaultContext'
import { useToast } from '../context/ToastContext'
import { LIST_COLORS, listHex } from '../theme'
import { Icon } from './Icons'
import Sheet, { Confirm, SheetTitle } from './Sheet'

/** Create, rename/recolour or delete a list. Deleting never deletes entries. */
export default function ListSheet({ list, onClose, onSaved, onDeleted }) {
  const { saveList, removeList } = useVault()
  const toast = useToast()
  const [name, setName] = useState(list?.name || '')
  const [color, setColor] = useState(list ? listHex(list.color) : LIST_COLORS[0])
  const [del, setDel] = useState(false)
  return (
    <Sheet onClose={onClose} label={list ? 'Edit list' : 'New list'}>
      {(close) => (
        <>
          <SheetTitle>{list ? 'Edit list' : 'New list'}</SheetTitle>
          <div className="fld"><label htmlFor="nl-n">Name</label><input id="nl-n" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Travel" maxLength={30} autoComplete="off" autoFocus style={{ fontFamily: 'PJ' }} /></div>
          <div className="fld"><label>Colour</label>
            <div role="radiogroup" aria-label="Colour" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 8 }}>
              {LIST_COLORS.map((c) => (
                <button key={c} type="button" role="radio" aria-checked={color === c} aria-label={`Colour ${c}`} className="pr" onClick={() => setColor(c)}
                  style={{ width: 40, height: 40, borderRadius: '50%', background: c, display: 'grid', placeItems: 'center', color: '#fff', outline: color === c ? '3px solid var(--ink)' : 'none', outlineOffset: 2 }}>{color === c && <Icon name="check" style={{ width: 18 }} />}</button>
              ))}
            </div></div>
          <div className="row2">
            {list && <button className="btn d pr" style={{ flex: .5 }} onClick={() => setDel(true)} aria-label="Delete list"><Icon name="trash" style={{ margin: 'auto' }} /></button>}
            <button className="btn s pr" onClick={close}>Cancel</button>
            <button className="btn pr" style={{ flex: 1.4 }} onClick={async () => { try { const id = await saveList({ id: list?.id, name, color }); toast(list ? 'List updated' : 'List created', 'success'); onSaved?.(id); close() } catch (e) { toast(e.message, 'error') } }}>{list ? 'Save' : 'Create list'}</button>
          </div>
          {del && <Confirm title="Delete this list?" action="Delete list" onClose={() => setDel(false)} body={<>“{list.name}” is removed. Its entries are kept and simply have no list.</>} onConfirm={async () => { await removeList(list.id); toast('List deleted', 'info'); onDeleted?.(); close() }} />}
        </>
      )}
    </Sheet>
  )
}
