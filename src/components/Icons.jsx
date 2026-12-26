import { useEffect, useState } from 'react'

const P = {eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',eyeoff:'<path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0112 6c6 0 10 6 10 6a17 17 0 01-3.2 3.7M6.5 7.5A17 17 0 002 12s4 7 10 7a9.6 9.6 0 004-.9"/>',plus:'<path d="M12 5v14M5 12h14"/>',home:'<path d="M4 11l8-7 8 7v9H4z"/>',star:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',note:'<path d="M6 3h8l4 4v14H6z"/><path d="M9 12h6M9 16h6"/>',lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',list:'<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',copy:'<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 012-2h9"/>',bell:'<path d="M6 16V11a6 6 0 0112 0v5l2 2H4z"/><path d="M10 21h4"/>',cloud:'<path d="M7 18a4.5 4.5 0 01-.5-9A6 6 0 0118 10a4 4 0 010 8z"/>',search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',scan:'<path d="M4 8V5a1 1 0 011-1h3M16 4h3a1 1 0 011 1v3M20 16v3a1 1 0 01-1 1h-3M8 20H5a1 1 0 01-1-1v-3M7 12h10"/>',back:'<path d="M15 6l-6 6 6 6"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',chev:'<path d="M9 6l6 6-6 6"/>',dice:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 9h.01M15 15h.01M12 12h.01"/>',cal:'<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M8 3v4M16 3v4"/>',fp:'<path d="M12 11v4a6 6 0 01-1 3M8 14a4 4 0 118 0v1a9 9 0 01-1.500 5M5 12a7 7 0 0114 0v2M4 17a12 12 0 00.5-3"/>',shield:'<path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400"/>',type:'<path d="M5 6V4h14v2M12 4v16M9 20h6"/>',sound:'<path d="M5 9v6h4l5 4V5L9 9z"/><path d="M17 9a4 4 0 010 6"/>',vib:'<rect x="8" y="4" width="8" height="16" rx="2"/><path d="M4 8v8M20 8v8"/>',timer:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 3h6"/>',key:'<circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v3"/>',up:'<path d="M12 16V5M7 10l5-5 5 5M5 20h14"/>',share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.600 10.700l6.800-4M8.600 13.300l6.800 4"/>',dl:'<path d="M12 5v11M7 11l5 5 5-5M5 20h14"/>',trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',check:'<path d="M5 12l5 5 9-10"/>',warn:'<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/>',clip:'<path d="M20 11l-8 8a5 5 0 01-7-7l9-9a3.500 3.500 0 015 5l-9 9a2 2 0 01-3-3l8-8"/>'}

export const Icon = ({ name, className = '', style }) => (
  <i className={`ic ${className}`} style={style} aria-hidden="true"><svg viewBox="0 0 24 24" dangerouslySetInnerHTML={{ __html: P[name] || '' }} /></i>
)

const ticks = (r, n) => Array.from({ length: n }, (_, i) => {
  const big = i % 5 === 0
  return <line key={i} x1="0" y1={-r} x2="0" y2={-r + (big ? 9 : 5)} transform={`rotate(${(i * 360) / n})`} stroke={big ? 'rgba(255,255,255,.85)' : 'rgba(255,255,255,.4)'} strokeWidth={big ? 2.4 : 1.4} strokeLinecap="round" />
})
export const Ticks = ({ r, n }) => <>{ticks(r, n)}</>

/** The Brankas mark: rounded tile with a lock. inv = white tile, indigo lock. */
export function Mark({ inv = false, size = 40 }) {
  const a = inv ? '#fff' : '#4B3FE0', b = inv ? '#4B3FE0' : '#fff'
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="17" fill={a} />
      <path d="M21.5 30v-6.5a10.5 10.5 0 0121 0V30" fill="none" stroke={b} strokeWidth="5.5" strokeLinecap="round" />
      <rect x="18.5" y="29" width="27" height="21" rx="6" fill={b} />
      <circle cx="32" cy="38.5" r="3.2" fill={a} />
      <rect x="30.6" y="39" width="2.8" height="6" rx="1.4" fill={a} />
    </svg>
  )
}

/** The vault dial: 60-tick ring + brass notch + arc that fills to `score`. */
export function Dial({ size = 96, score = 0 }) {
  const C = 2 * Math.PI * 44
  const to = C * (1 - score / 100)
  const [off, setOff] = useState(C) // starts empty, fills to the real score (transform only, ~500 ms)
  useEffect(() => { const r = requestAnimationFrame(() => requestAnimationFrame(() => setOff(to))); return () => cancelAnimationFrame(r) }, [to])
  return (
    <svg width={size} height={size} viewBox="-60 -60 120 120" role="img" aria-label={`Security score ${score} out of 100`}>
      <circle r="44" fill="none" stroke="rgba(255,255,255,.2)" strokeWidth="7" />
      <circle className="arc" r="44" fill="none" stroke="#FFC24B" strokeWidth="7" strokeLinecap="round" strokeDasharray={C} style={{ strokeDashoffset: off }} transform="rotate(-90)" />
      {ticks(56, 60)}
      <path d="M0 -62 l-6 -9 h12z" fill="#FFC24B" />
      <text y="9" textAnchor="middle" fill="#fff" fontSize="27" fontWeight="800" fontFamily="PJ">{score}</text>
    </svg>
  )
}
