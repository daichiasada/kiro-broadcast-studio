// S3 key rules for folktale programs. Everything the generator writes or returns lives under PREFIX.
export const PREFIX = 'programs/folktales/'
export const WORK_ID_RE = /^[0-9]{1,8}$/
const NAME_RE = '[a-z0-9-]{1,40}'

export function assertWorkId(workId) {
  if (typeof workId !== 'string' || !WORK_ID_RE.test(workId)) throw new Error('Invalid work id')
  return workId
}

export const manifestKey = (workId) => `${PREFIX}${assertWorkId(workId)}/manifest.json`
export const partKey = (workId, n, ext) => {
  if (!Number.isInteger(n) || n < 1 || n > 99) throw new Error('Invalid part number')
  if (!['mp4', 'mp3', 'vtt'].includes(ext)) throw new Error('Invalid part extension')
  return `${PREFIX}${assertWorkId(workId)}/part-${n}.${ext}`
}
export const artKey = (workId, name, ext = 'svg') => {
  if (!new RegExp(`^${NAME_RE}$`).test(name)) throw new Error('Invalid art name')
  if (!['svg', 'png'].includes(ext)) throw new Error('Invalid art extension')
  return `${PREFIX}${assertWorkId(workId)}/art/${name}.${ext}`
}

// Intermediate files that make each stage resumable. They are never listed in a manifest or a handler result.
export const WORK_FILES = ['source', 'chunks', 'metadata', 'translation', 'parts']
export const jobKey = (workId) => `${PREFIX}${assertWorkId(workId)}/job.json`
const unit = (n, max) => {
  if (!Number.isInteger(n) || n < 0 || n > max) throw new Error('Invalid unit number')
  return n
}
/** work/<name>.json for one of WORK_FILES. */
export const workFileKey = (workId, name) => {
  if (!WORK_FILES.includes(name)) throw new Error('Invalid work file name')
  return `${PREFIX}${assertWorkId(workId)}/work/${name}.json`
}
export const translationSliceKey = (workId, n) => `${PREFIX}${assertWorkId(workId)}/work/translation-${unit(n, 9999)}.json`
export const speechMetaKey = (workId, ord) => `${PREFIX}${assertWorkId(workId)}/work/audio-${unit(ord, 99999)}.json`
export const speechAudioKey = (workId, ord) => `${PREFIX}${assertWorkId(workId)}/work/audio-${unit(ord, 99999)}.mp3`
export const renderMetaKey = (workId, n) => `${PREFIX}${assertWorkId(workId)}/work/render-${unit(n, 99)}.json`

const KEY_RE = new RegExp(
  `^${PREFIX}[0-9]{1,8}/(?:manifest\\.json|job\\.json|part-[0-9]{1,2}\\.(?:mp4|mp3|vtt)|art/${NAME_RE}\\.(?:svg|png)` +
  `|work/(?:${WORK_FILES.join('|')}|translation-[0-9]{1,4}|audio-[0-9]{1,5}|render-[0-9]{1,2})\\.json|work/audio-[0-9]{1,5}\\.mp3)$`,
)

/** True only for keys this project builds itself: no URLs, no "..", no other prefix. */
export function isFolktaleKey(key) {
  return typeof key === 'string' && key.length <= 200 && !key.includes('..') && KEY_RE.test(key)
}

/** Same check, and the key must belong to one work. */
export function isKeyOfWork(key, workId) {
  return isFolktaleKey(key) && key.startsWith(`${PREFIX}${workId}/`)
}

export const CONTENT_TYPES = {
  json: 'application/json', mp4: 'video/mp4', mp3: 'audio/mpeg', vtt: 'text/vtt', svg: 'image/svg+xml', png: 'image/png',
}
