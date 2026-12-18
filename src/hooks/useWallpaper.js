import { useEffect, useState } from 'react'
import { usePrefs } from '../context/PrefsContext'
import { loadWallpaperUrl } from '../services/WallpaperService'

/** Home wallpaper as a data: URL (null when none is set). */
export function useWallpaperUrl() {
  const { wallpaper, wpRev } = usePrefs()
  const [url, setUrl] = useState(null)
  useEffect(() => {
    if (!wallpaper) { setUrl(null); return }
    let live = true
    loadWallpaperUrl().then((u) => live && setUrl(u))
    return () => { live = false }
  }, [wallpaper, wpRev])
  return url
}
