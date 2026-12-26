/**
 * ShareService — "Share to Brankas" (Web Share Target, installed Android PWA).
 * The service worker receives the shared text via POST and parks it in a short-lived Cache entry, then
 * redirects to /?share=1 (the text is never put in a URL or in history). On start we read it ONCE, delete
 * it immediately and keep it only in memory. It is shown only after unlock and dropped after save / cancel.
 */
let pending = null

export async function initShare() {
  try {
    const c = await caches.open('brankas-share')
    const hit = await c.match('/__share')
    if (hit) {
      const data = await hit.json()
      await c.delete('/__share') // wipe the transient copy right away
      if (new URLSearchParams(location.search).get('share')) pending = String(data.text || '').slice(0, 20000)
    }
  } catch { /* caches unavailable: nothing to import */ }
  if (location.search.includes('share=')) history.replaceState(null, '', '/')
}
export const takeShared = () => { const t = pending; pending = null; return t }
export const hasShared = () => pending !== null
