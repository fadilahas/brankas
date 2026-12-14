// Renders public/favicon.svg into the PNG icons required by iOS/Android.
// Usage (optional, icons are already committed): node scripts/generate-icons.mjs
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')
import { readFileSync } from 'node:fs'
const svg = readFileSync(new URL('../public/favicon.svg', import.meta.url), 'utf8')
const full = svg.replace('rx="112"', 'rx="0"') // iOS/maskable icons must be square (OS applies the mask)
const jobs = [
  ['icon-192.png', 192, svg, 0], ['icon-512.png', 512, svg, 0],
  ['apple-touch-icon.png', 180, full, 0], ['maskable-512.png', 512, full, 0.1]
]
const b = await chromium.launch(), p = await b.newPage()
for (const [name, size, src, pad] of jobs) {
  await p.setViewportSize({ width: size, height: size })
  const inner = pad ? `<div style="width:100%;height:100%;background:#4F6BED;display:flex;align-items:center;justify-content:center">${src.replace('<svg ', `<svg width="${size}" height="${size}" `)}</div>` : src.replace('<svg ', `<svg width="${size}" height="${size}" `)
  await p.setContent(`<html><body style="margin:0;background:transparent">${inner}</body></html>`)
  await p.screenshot({ path: `public/icons/${name}`, omitBackground: !pad && src === svg, clip: { x: 0, y: 0, width: size, height: size } })
}
await b.close(); console.log('icons generated')
