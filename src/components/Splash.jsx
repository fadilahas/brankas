import { Mark, Ticks } from './Icons'
import { CREDIT } from '../theme'

// 3 seconds: the dial ring turns and locks, the notch turns brass, the white bar fills.
export default function Splash() {
  return (
    <div className="splash" role="status" aria-label="Brankas is loading">
      <div className="glow" />
      <div className="dl">
        <svg width="200" height="200" viewBox="-100 -100 200 200" aria-hidden="true">
          <g className="ring"><Ticks r={92} n={60} /><path className="nt" d="M0 -98 l-6 -9 h12z" /></g>
        </svg>
        <div className="tl"><Mark inv size={100} /></div>
      </div>
      <div className="nm"><b>Brankas</b><span>Your notes and passwords, locked.</span></div>
      <div className="pb"><i /></div>
      <div className="cr">{CREDIT}</div>
    </div>
  )
}
