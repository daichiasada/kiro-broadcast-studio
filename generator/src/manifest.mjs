// The 'folktale' program manifest (design.md) and the handler result. Media references are S3 keys only.
import { isKeyOfWork, manifestKey, partKey, assertWorkId } from './keys.mjs'
import { MAX_PART_SECONDS } from './parts.mjs'

export const PART_SECONDS_TOLERANCE = 60 // real audio may run a little over the 900 s target
const CARD_RE = /^https:\/\/www\.aozora\.gr\.jp\/cards\/[0-9]{1,8}\/card[0-9]{1,8}\.html$/

export function buildCredits({ title, author, cardUrl, partCount }) {
  const parts = partCount > 1 ? ` Shown in ${partCount} parts.` : ''
  return `Original work: "${title}" by ${author} (public domain), from Aozora Bunko: ${cardUrl}. Translation and narration by Kiro Broadcast Studio.${parts}`
}

/**
 * work: result of fetchWork. metadata: { genre, summary, characters }. title: English title.
 * parts: [{ title, seconds }] in order. Keys are built here from the work ID and part number.
 */
export function buildManifest({ work, title, metadata, parts }) {
  assertWorkId(work.workId)
  const manifest = {
    id: `f-${work.workId}`,
    kind: 'folktale',
    title,
    genre: metadata.genre,
    source: {
      name: 'Aozora Bunko',
      url: work.cardUrl,
      aozoraCardUrl: work.cardUrl,
      author: work.author,
      authorDeathYear: work.authorDeathYear,
      copyrightField: work.copyrightField,
    },
    parts: parts.map((p, i) => ({
      title: p.title,
      seconds: p.seconds,
      videoKey: partKey(work.workId, i + 1, 'mp4'),
      audioKey: partKey(work.workId, i + 1, 'mp3'),
      captionsKey: partKey(work.workId, i + 1, 'vtt'),
    })),
    characters: metadata.characters.map((c) => ({ name: c.name, description: c.description })),
    summary: metadata.summary,
    credits: buildCredits({ title: work.title, author: work.author, cardUrl: work.cardUrl, partCount: parts.length }),
  }
  return validateManifest(manifest)
}

const nonEmpty = (v, max = 1000) => typeof v === 'string' && v.trim() !== '' && v.length <= max

/** Returns the manifest or throws with every problem found. */
export function validateManifest(m) {
  const errors = []
  const e = (msg) => errors.push(msg)
  if (!m || typeof m !== 'object') throw new Error('Manifest is not an object')
  const workId = /^f-([0-9]{1,8})$/.exec(m.id ?? '')?.[1]
  if (!workId) e('id must be f-<work id>')
  if (m.kind !== 'folktale') e('kind must be folktale')
  for (const k of ['title', 'genre', 'summary', 'credits']) if (!nonEmpty(m[k], 2000)) e(`${k} is required`)
  if ('youtubeId' in m) e('folktale has no youtubeId')
  const s = m.source
  if (!s || s.name !== 'Aozora Bunko') e('source.name must be Aozora Bunko')
  else {
    if (!CARD_RE.test(s.aozoraCardUrl ?? '')) e('source.aozoraCardUrl must be an Aozora card URL')
    if (!/^https:\/\/www\.aozora\.gr\.jp\//.test(s.url ?? '')) e('source.url must be on www.aozora.gr.jp')
    if (!nonEmpty(s.author, 200)) e('source.author is required')
    if (!Number.isInteger(s.authorDeathYear) || s.authorDeathYear < 1000 || s.authorDeathYear > 3000) e('source.authorDeathYear is required')
    if (!nonEmpty(s.copyrightField, 200)) e('source.copyrightField is required')
    if (s.copyrightField !== 'なし' && s.copyrightField !== 'not-listed') e('source.copyrightField must be なし or not-listed')
  }
  if (!Array.isArray(m.parts) || m.parts.length < 1) e('parts needs at least 1 entry')
  else m.parts.forEach((p, i) => {
    const n = i + 1
    if (!nonEmpty(p.title, 80)) e(`parts[${i}].title is required`)
    if (!Number.isFinite(p.seconds) || p.seconds <= 0 || p.seconds > MAX_PART_SECONDS + PART_SECONDS_TOLERANCE) e(`parts[${i}].seconds must be 1 to ${MAX_PART_SECONDS + PART_SECONDS_TOLERANCE}`)
    for (const [field, ext] of [['videoKey', 'mp4'], ['audioKey', 'mp3'], ['captionsKey', 'vtt']]) {
      if (!workId || p[field] !== partKey(workId, n, ext)) e(`parts[${i}].${field} must be the S3 key for part ${n}`)
      else if (!isKeyOfWork(p[field], workId)) e(`parts[${i}].${field} is not a folktale key`)
    }
  })
  if (!Array.isArray(m.characters) || m.characters.length < 3) e('characters needs at least 3 entries')
  else m.characters.forEach((c, i) => { if (!nonEmpty(c?.name, 100) || !nonEmpty(c?.description, 400)) e(`characters[${i}] needs name and description`) })
  // No URL may hide anywhere in the media fields.
  for (const p of Array.isArray(m.parts) ? m.parts : []) for (const v of Object.values(p)) if (typeof v === 'string' && /:\/\/|\.\./.test(v)) e('parts must not contain URLs or ..')
  if (errors.length) throw new Error(`Invalid manifest: ${errors.join('; ')}`)
  return m
}

/** Every S3 key a manifest points to, plus the manifest itself. */
export function manifestKeys(m, characterKeys = []) {
  const workId = m.id.slice(2)
  return [manifestKey(workId), ...m.parts.flatMap((p) => [p.videoKey, p.audioKey, p.captionsKey]), ...characterKeys]
}

/** What the Lambda handler returns: keys only. No URLs, no text of the work. */
export function buildHandlerResult({ manifest, characterKeys = [] }) {
  validateManifest(manifest)
  const workId = manifest.id.slice(2)
  const keys = manifestKeys(manifest, characterKeys)
  const result = { ok: true, workId, manifestKey: manifestKey(workId), keys }
  assertKeysOnly(result)
  return result
}

/** Throws if any string inside the result is not a valid folktale key (workId and ok are the only other values). */
export function assertKeysOnly(result) {
  for (const k of result.keys) if (!isKeyOfWork(k, result.workId)) throw new Error(`Handler result has a non-key value: ${String(k).slice(0, 40)}`)
  if (!isKeyOfWork(result.manifestKey, result.workId)) throw new Error('Handler result manifestKey is invalid')
  const extra = Object.keys(result).filter((k) => !['ok', 'workId', 'manifestKey', 'keys'].includes(k))
  if (extra.length) throw new Error(`Handler result has unexpected fields: ${extra.join(', ')}`)
}
