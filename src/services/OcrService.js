/**
 * OcrService — on-device text recognition (Tesseract.js, WebAssembly). Everything is self-hosted under
 * /ocr/ (worker, core, English + Indonesian language data). The image never leaves the device; the first
 * scan downloads ~6 MB from this site once, the service worker keeps it for offline use.
 */
export async function recognize(file, onProgress) {
  const { createWorker } = await import('tesseract.js')
  const worker = await createWorker(['eng', 'ind'], 1, {
    workerPath: '/ocr/worker.min.js',
    corePath: '/ocr/core',
    langPath: '/ocr/lang',
    workerBlobURL: false, // load the worker from our own origin (CSP: worker-src 'self')
    cacheMethod: 'none',
    logger: (m) => { if (m.status === 'recognizing text' && onProgress) onProgress(Math.round(m.progress * 100)) }
  })
  try {
    const { data } = await worker.recognize(file)
    return (data.text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  } finally {
    await worker.terminate()
  }
}
