/// Service worker (injectManifest): offline app shell + OCR files cached on first use + Share Target receiver.
import { clientsClaim } from 'workbox-core'
import { precacheAndRoute, cleanupOutdatedCaches, createHandlerBoundToURL } from 'workbox-precaching'
import { registerRoute, NavigationRoute } from 'workbox-routing'
import { CacheFirst } from 'workbox-strategies'
import { CacheableResponsePlugin } from 'workbox-cacheable-response'

self.skipWaiting()
clientsClaim()
cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)

// OCR language data / WebAssembly (~12 MB) is not precached; it is stored the first time a screenshot is scanned.
registerRoute(({ url }) => url.origin === self.location.origin && url.pathname.startsWith('/ocr/'),
  new CacheFirst({ cacheName: 'brankas-ocr', plugins: [new CacheableResponsePlugin({ statuses: [200] })] }))

registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html'), { denylist: [/^\/share-target/] }))

// Web Share Target: text shared from another app (POST). Park it in a Cache entry (never in a URL), then open the app.
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  if (event.request.method !== 'POST' || url.pathname !== '/share-target') return
  event.respondWith((async () => {
    try {
      const form = await event.request.formData()
      const text = [form.get('title'), form.get('text'), form.get('url')].filter((x) => typeof x === 'string' && x).join('\n')
      const cache = await caches.open('brankas-share')
      await cache.put('/__share', new Response(JSON.stringify({ text }), { headers: { 'Content-Type': 'application/json' } }))
    } catch { /* nothing to share */ }
    return Response.redirect('/?share=1', 303)
  })())
})
