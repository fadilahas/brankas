/**
 * WallpaperService — optional Home wallpaper from the user's own photo.
 * The picked image is decoded, orientation-corrected, shrunk to ≤ 1600 px and re-encoded as JPEG (< 400 KB).
 * Re-encoding also drops EXIF metadata (location, camera, date). It is stored ONLY in this device's IndexedDB:
 * not encrypted, not part of any backup, never uploaded. It is shown on Home only (i.e. after unlock).
 */
import * as DB from './DatabaseService'

const MAX_SIDE = 1600
const MAX_BYTES = 400 * 1024
const toBlob = (c, q) => new Promise((res) => c.toBlob(res, 'image/jpeg', q))

export async function prepareWallpaper(file) {
  if (!file || !file.type.startsWith('image/')) throw new Error('Please choose an image file')
  let bmp
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }) } catch { throw new Error('This image format is not supported') }
  let scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height))
  for (let round = 0; round < 4; round++, scale *= 0.8) {
    const c = document.createElement('canvas')
    c.width = Math.max(1, Math.round(bmp.width * scale)); c.height = Math.max(1, Math.round(bmp.height * scale))
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height)
    for (const q of [0.82, 0.7, 0.58, 0.46]) { const b = await toBlob(c, q); if (b && b.size <= MAX_BYTES) { bmp.close?.(); return b } }
  }
  bmp.close?.()
  throw new Error('Could not shrink this image enough — try another one')
}

export const saveWallpaper = async (file) => DB.putWallpaper(await prepareWallpaper(file))
export const clearWallpaper = () => DB.deleteWallpaper()

/** data: URL (allowed by the existing CSP `img-src 'self' data:`) or null. */
export async function loadWallpaperUrl() {
  const b = await DB.getWallpaper().catch(() => null)
  if (!b) return null
  return new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => res(null); r.readAsDataURL(b) })
}
