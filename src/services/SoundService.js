/**
 * SoundService — a short glass "clink" synthesised with the Web Audio API (no audio file, works offline).
 * Played once after a successful unlock. Browsers only allow audio after a user gesture, so
 * prime() is called synchronously inside the submit handler, and playUnlock() after success.
 */
let ctx
export function prime() {
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)()
    if (ctx.state === 'suspended') ctx.resume()
  } catch { /* audio unavailable */ }
}
function ping(freq, start, dur, vol) {
  const o = ctx.createOscillator(), g = ctx.createGain()
  o.type = 'sine'; o.frequency.value = freq
  g.gain.setValueAtTime(0.0001, start)
  g.gain.exponentialRampToValueAtTime(vol, start + 0.008)
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur)
  o.connect(g).connect(ctx.destination)
  o.start(start); o.stop(start + dur + 0.02)
}
export function playUnlock() {
  prime()
  if (!ctx) return
  const t = ctx.currentTime
  ping(1318.5, t, 0.5, 0.22) // E6
  ping(1975.5, t + 0.07, 0.55, 0.16) // B6
  ping(2637, t + 0.14, 0.7, 0.1) // E7 shimmer
}
