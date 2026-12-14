// Small shared Fluent-style primitives.
import { useEffect, useState } from 'react'
import { Icon } from './Icons'
import { passwordStrength } from '../services/EncryptionService'

export const inputCls = 'w-full rounded-md border border-[#C8C6C4] bg-white px-3 py-2.5 text-base text-[#323130] outline-none transition placeholder:text-[#A19F9D] focus:border-[#0078D4] focus:ring-1 focus:ring-[#0078D4] dark:border-[#484644] dark:bg-[#1B1A19] dark:text-white md:text-sm'

export function Spinner({ className = 'h-4 w-4' }) {
  return <span className={`inline-block animate-spin rounded-full border-2 border-current border-r-transparent ${className}`} aria-hidden />
}

export function Button({ children, variant = 'primary', color = 'bg-[#0078D4] hover:bg-[#106EBE]', busy, className = '', ...p }) {
  const v = {
    primary: `${color} text-white shadow-fluent`,
    secondary: 'bg-white text-[#323130] border border-[#C8C6C4] hover:bg-[#F3F2F1] dark:bg-[#2D2C2B] dark:text-white dark:border-[#484644] dark:hover:bg-[#3B3A39]',
    danger: 'bg-[#C50F1F] hover:bg-[#A80000] text-white shadow-fluent',
    ghost: 'text-[#323130] hover:bg-black/5 dark:text-white dark:hover:bg-white/10'
  }[variant]
  return (
    <button {...p} disabled={busy || p.disabled} className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold transition active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-50 ${v} ${className}`}>
      {busy && <Spinner />}
      {children}
    </button>
  )
}

export function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-semibold text-[#323130] dark:text-[#E1DFDD]">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-[#605E5C] dark:text-[#A19F9D]">{hint}</span>}
    </label>
  )
}

/** Password input with show/hide toggle. Never autocompleted by the browser. */
export function PasswordField({ value, onChange, placeholder, autoFocus, autoComplete = 'off', className = '', extra, mono, ...p }) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <input {...p} type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoFocus={autoFocus}
        autoComplete={autoComplete} autoCapitalize="off" autoCorrect="off" spellCheck={false}
        className={`${inputCls} ${extra ? 'pr-20' : 'pr-11'} ${mono ? 'font-mono tracking-wide' : ''} ${className}`} />
      <div className="absolute inset-y-0 right-1 flex items-center">
        {extra}
        <button type="button" onClick={() => setShow((s) => !s)} className="rounded p-2 text-[#605E5C] hover:bg-black/5 dark:text-[#C8C6C4] dark:hover:bg-white/10" aria-label={show ? 'Hide password' : 'Show password'}>
          <Icon name={show ? 'eyeOff' : 'eye'} className="h-[18px] w-[18px]" />
        </button>
      </div>
    </div>
  )
}

const STR = [['Very weak', 'bg-[#C50F1F]'], ['Weak', 'bg-[#DA3B01]'], ['Fair', 'bg-[#FFB900]'], ['Strong', 'bg-[#8CBD18]'], ['Excellent', 'bg-[#107C10]']]
export function StrengthMeter({ password }) {
  const s = passwordStrength(password)
  if (!password) return null
  return (
    <div className="mt-2" aria-live="polite">
      <div className="flex gap-1">
        {[0, 1, 2, 3, 4].map((i) => <span key={i} className={`h-1.5 flex-1 rounded-full transition ${i <= s ? STR[s][1] : 'bg-[#E1DFDD] dark:bg-[#3B3A39]'}`} />)}
      </div>
      <p className="mt-1 text-xs text-[#605E5C] dark:text-[#A19F9D]">Strength: <b>{STR[s][0]}</b></p>
    </div>
  )
}

export function Modal({ open, onClose, title, icon, iconCls = 'bg-[#DEECF9] text-[#0078D4]', children }) {
  useEffect(() => {
    if (!open) return
    const k = (e) => e.key === 'Escape' && onClose?.()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 p-0 backdrop-blur-[2px] sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div role="dialog" aria-modal="true" className="w-full max-w-md animate-sheet rounded-t-2xl bg-white p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-fluent3 dark:bg-[#292827] sm:animate-rise sm:rounded-xl sm:pb-6">
        <div className="mb-4 flex items-center gap-3">
          {icon && <span className={`grid h-10 w-10 place-items-center rounded-full ${iconCls}`}><Icon name={icon} className="h-5 w-5" /></span>}
          <h2 className="text-lg font-semibold">{title}</h2>
        </div>
        {children}
      </div>
    </div>
  )
}

/** Renders a password with colour-coded characters (digits blue, symbols pink) for legibility. */
export function ColoredSecret({ value }) {
  return (
    <span className="font-mono tracking-wide">
      {[...value].map((c, i) => (
        <span key={i} className={/\d/.test(c) ? 'text-[#0078D4] dark:text-[#4BA0E8]' : /[^A-Za-z]/.test(c) ? 'text-[#E3008C] dark:text-[#FF6CC4]' : ''}>{c}</span>
      ))}
    </span>
  )
}
