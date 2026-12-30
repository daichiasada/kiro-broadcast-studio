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

const KEY_RE = new RegExp(`^${PREFIX}[0-9]{1,8}/(?:manifest\\.json|part-[0-9]{1,2}\\.(?:mp4|mp3|vtt)|art/${NAME_RE}\\.(?:svg|png))$`)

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
