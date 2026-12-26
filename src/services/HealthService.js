/**
 * HealthService — on-device password health check. Pure functions: passwords never leave the device,
 * and only entry ids + counts are returned (never the passwords themselves).
 */
export const OLD_DAYS = 180
export const isWeak = (p) => !p || p.length < 10 || !/[^A-Za-z0-9]/.test(p) || !/\d/.test(p)

/** secrets: [{ id, pw, updatedAt }] → { weak:[id], reused:[id], old:[id], total, score } */
export function analyze(secrets, now = Date.now()) {
  const weak = [], old = [], count = new Map()
  for (const s of secrets) count.set(s.pw, (count.get(s.pw) || 0) + 1)
  const reused = []
  for (const s of secrets) {
    if (isWeak(s.pw)) weak.push(s.id)
    if (count.get(s.pw) > 1) reused.push(s.id)
    if (now - (s.updatedAt || now) > OLD_DAYS * 86400_000) old.push(s.id)
  }
  const score = Math.max(0, 100 - weak.length * 5 - Math.ceil(reused.length / 2) * 4 - old.length * 3)
  return { weak, reused, old, total: secrets.length, score: secrets.length ? score : 100 }
}
export const verdict = (score) => (score >= 90 ? 'Strong' : score >= 70 ? 'Good, can be better' : 'Needs attention')
