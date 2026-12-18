/**
 * FileService — attachments are ZIP-compressed (gzip, native CompressionStream) and then
 * AES-256-GCM encrypted BEFORE they touch IndexedDB or a backup. Plain file bytes never leave RAM.
 * Limits keep the Google Sheets backup practical: 5 MB per file, 10 MB of attachments in total.
 */
export const MAX_FILE_BYTES = 5 * 1024 * 1024
export const MAX_TOTAL_BYTES = 10 * 1024 * 1024

const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer())
export const canGzip = typeof CompressionStream === 'function'
export const gzip = (bytes) => pipe(bytes, new CompressionStream('gzip'))
export const gunzip = (bytes) => pipe(bytes, new DecompressionStream('gzip'))

export const fmtBytes = (n) => (n < 1024 ? n + ' B' : n < 1048576 ? Math.round(n / 1024) + ' KB' : (n / 1048576).toFixed(1) + ' MB')
