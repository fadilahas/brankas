// Opening splash — gradient brand screen (fixed design), shown for exactly 2 seconds on every launch, then the lock screen.
import { CREDIT } from '../theme'

export default function Splash() {
  return (
    <div className="fixed inset-0 overflow-hidden bg-gradient-to-br from-[#0078D4] via-[#4F6BED] to-[#8661C5] text-white" role="status" aria-label="Loading Brankas">
      <div aria-hidden className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#00B7C3]/40 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-32 -right-20 h-96 w-96 rounded-full bg-[#E3008C]/30 blur-3xl" />
      <div className="relative flex h-full flex-col items-center justify-center">
        <img src="/favicon.svg" alt="" className="h-28 w-28 animate-rise rounded-[28px] shadow-fluent3" />
        <h1 className="mt-5 text-[2.5rem] leading-none">Brankas</h1>
        <div className="mt-8 h-1 w-32 overflow-hidden rounded-full bg-white/25"><div className="h-1 animate-load rounded-full bg-white" /></div>
      </div>
      <p className="absolute inset-x-0 bottom-[max(1.5rem,env(safe-area-inset-bottom))] px-6 text-center text-[0.6875rem] text-white/90">{CREDIT}</p>
    </div>
  )
}
