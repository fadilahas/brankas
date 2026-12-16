import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// PWA: generates the Web App Manifest + a Workbox service worker that precaches
// the whole app shell, so Brankas opens fully offline after the first visit.
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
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
        background_color: '#FFFFFF',
        theme_color: '#FFFFFF',
        categories: ['productivity', 'utilities', 'security'],
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest}'],
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
        // Never cache backup traffic (Google Apps Script) — always network.
        navigateFallbackDenylist: [/^\/api\//]
      }
    })
  ],
  build: { target: 'es2020', sourcemap: false, minify: true, cssMinify: true }
})
