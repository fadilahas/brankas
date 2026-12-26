import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// PWA: Web App Manifest + Workbox service worker (src/sw.js) that precaches the whole app shell,
// so Brankas opens fully offline after the first visit.
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      strategies: 'injectManifest', // custom service worker (src/sw.js): offline shell + OCR cache + Share Target
      srcDir: 'src',
      filename: 'sw.js',
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        id: '/',
        name: 'Brankas — Secure Notes & Passwords',
        short_name: 'Brankas',
        description: 'Zero-knowledge, offline-first notes & password vault.',
        lang: 'en',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'any',
        background_color: '#F3F2FF',
        theme_color: '#4B3FE0',
        categories: ['productivity', 'utilities', 'security'],
        // "Share to Brankas": Android installed PWA only. The service worker receives the POST (see src/sw.js).
        share_target: { action: '/share-target', method: 'POST', enctype: 'multipart/form-data', params: { title: 'title', text: 'text', url: 'url' } },
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2,webmanifest}'],
        globIgnores: ['ocr/**'], // OCR files (~12 MB) are cached on first scan instead (see sw.js)
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024
      }
    })
  ],
  build: { target: 'es2020', sourcemap: false, minify: true, cssMinify: true }
})
