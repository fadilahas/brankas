// Bottom sheet (phone) / centred dialog or side panel (desktop). Slides in with ease-out, closes in 200 ms.
import { useCallback, useEffect, useRef, useState } from 'react'
import { useToast } from '../context/ToastContext'

const stack = [] // open sheets, topmost last: Escape only closes the top one

export default function Sheet({ onClose, label, entry = false, children, busy = false }) {
  const [open, setOpen] = useState(false)
  const ref = useRef()
  const close = useCallback(() => { setOpen(false); setTimeout(onClose, 220) }, [onClose])
  useEffect(() => { const r = requestAnimationFrame(() => requestAnimationFrame(() => setOpen(true))); return () => cancelAnimationFrame(r) }, [])
  const latest = useRef({})
  latest.current = { close, busy }
  useEffect(() => {
    const me = {}
    stack.push(me) // registered once, so the stacking order is the opening order
    const k = (e) => { if (e.key === 'Escape' && !latest.current.busy && stack[stack.length - 1] === me) latest.current.close() }
    window.addEventListener('keydown', k)
    return () => { window.removeEventListener('keydown', k); stack.splice(stack.indexOf(me), 1) }
  }, [])
  useEffect(() => { if (open) ref.current?.focus({ preventScroll: true }) }, [open])
  return (
    <div className={`sw ${open ? 'open' : ''}`}>
      <div className="bd" onClick={() => !busy && close()} />
      <div className={`sh ${entry ? 'entry' : ''}`} ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={label} style={{ outline: 'none' }}>
        <div className="grab" />
        {typeof children === 'function' ? children(close) : children}
      </div>
    </div>
  )
}

export const SheetTitle = ({ children, right }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '4px 20px 2px' }}>
    <div style={{ flex: 1, fontSize: '1.1875rem', fontWeight: 800 }}>{children}</div>{right}
  </div>
)

export const Toggle = ({ on, onChange, label }) => (
  <button type="button" className={`tg pr ${on ? 'on' : ''}`} role="switch" aria-checked={!!on} aria-label={label} onClick={() => onChange(!on)} />
)

export const Segmented = ({ value, onChange, options, label }) => (
  <div className="seg" role="radiogroup" aria-label={label}>
    {options.map(([v, l]) => <button key={v} type="button" role="radio" aria-checked={value === v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>{l}</button>)}
  </div>
)

export function Confirm({ title, body, action, danger = true, disabled = false, onClose, onConfirm, extra }) {
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  return (
    <Sheet onClose={onClose} label={title} busy={busy}>
      {(close) => (
        <>
          <SheetTitle>{title}</SheetTitle>
          <div style={{ padding: '6px 20px', color: 'var(--mut)', fontSize: '.84375rem', lineHeight: 1.5 }}>{body}</div>
          {extra}
          <div className="row2">
            <button className="btn s pr" onClick={close}>Cancel</button>
            <button className={`btn ${danger ? 'd' : ''} pr`} style={{ flex: 1.4 }} disabled={busy || disabled} onClick={async () => { setBusy(true); try { await onConfirm(); close() } catch (e) { toast(e.message === 'WRONG_PASSWORD' ? 'Wrong master password' : e.message || 'Something went wrong', 'error') } finally { setBusy(false) } }}>{action}</button>
          </div>
        </>
      )}
    </Sheet>
  )
}
