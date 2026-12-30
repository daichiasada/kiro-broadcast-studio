import raw from '../shared/programs.json'

export interface Scene { title: string; text: string }

/** One part of a folktale as listed in programs.json. Keys are S3 keys; the server turns them into presigned URLs. */
export interface FolktalePart {
  title: string
  seconds: number
  videoKey: string
  audioKey: string
  captionsKey: string
}
/** Credit data of a folktale (design.md manifest schema). */
export interface FolktaleSource {
  aozoraCardUrl: string
  author: string
  authorDeathYear: number
  copyrightField: string
}
/** What a folktale part airs with: which tale, which part, and the credit data. */
export interface FolktaleInfo {
  workId: string
  /** 1-based. */
  part: number
  partCount: number
  partTitle: string
  author: string
  authorDeathYear: number
  aozoraCardUrl: string
  credits: string
}

export interface Program {
  id: string
  kind: 'video' | 'article' | 'folktale'
  title: string
  source: { name: string; url: string }
  /** Length in seconds. Videos use the real length. Articles are scenes x sceneSeconds. A folktale part uses its own length. */
  seconds: number
  summary: string
  youtubeId?: string
  scenes?: Scene[]
  sceneSeconds?: number
  folktale?: FolktaleInfo
}

/** An entry of programs.json before folktale parts are expanded. */
export interface RawProgram extends Omit<Program, 'seconds' | 'source' | 'folktale'> {
  seconds?: number
  source: Program['source'] & Partial<FolktaleSource>
  genre?: string
  parts?: FolktalePart[]
  characters?: { name: string; description: string }[]
  credits?: string
}

/** The longest part a folktale may have: 15 minutes plus the tolerance the generator allows for real audio. */
export const MAX_FOLKTALE_PART_SECONDS = 900 + 60
const FOLKTALE_KEY_RE = /^programs\/folktales\/([0-9]{1,8})\/part-([0-9]{1,2})\.(mp4|mp3|vtt)$/

/** Problems of a folktale entry. Empty means valid. Keys must be folktale S3 keys of this work and part, never URLs. */
export function folktaleProblems(p: RawProgram): string[] {
  const errors: string[] = []
  const workId = /^f-([0-9]{1,8})$/.exec(p.id)?.[1]
  if (!workId) errors.push('id must be f-<work id>')
  if (p.kind !== 'folktale') errors.push('kind must be folktale')
  if (p.youtubeId) errors.push('folktale has no youtubeId')
  const s = p.source
  if (s?.name !== 'Aozora Bunko') errors.push('source.name must be Aozora Bunko')
  if (!/^https:\/\/www\.aozora\.gr\.jp\/cards\/[0-9]{1,8}\/card[0-9]{1,8}\.html$/.test(s?.aozoraCardUrl ?? '')) errors.push('source.aozoraCardUrl must be an Aozora card URL')
  if (!s?.author) errors.push('source.author is required')
  if (!Number.isInteger(s?.authorDeathYear)) errors.push('source.authorDeathYear is required')
  if (!p.credits || !/Aozora Bunko/.test(p.credits)) errors.push('credits must name Aozora Bunko')
  if (!p.parts?.length) errors.push('parts needs at least 1 entry')
  p.parts?.forEach((part, i) => {
    if (!(part.seconds > 0 && part.seconds <= MAX_FOLKTALE_PART_SECONDS)) errors.push(`parts[${i}].seconds must be 1 to ${MAX_FOLKTALE_PART_SECONDS}`)
    for (const [field, ext] of [['videoKey', 'mp4'], ['audioKey', 'mp3'], ['captionsKey', 'vtt']] as const) {
      const m = FOLKTALE_KEY_RE.exec(part[field] ?? '')
      if (!m || m[1] !== workId || Number(m[2]) !== i + 1 || m[3] !== ext) errors.push(`parts[${i}].${field} must be the S3 key for part ${i + 1}`)
    }
  })
  if ((p.characters?.length ?? 0) < 3) errors.push('characters needs at least 3 entries')
  return errors
}

/** Each part of a folktale is its own program with its own length. Other kinds stay as they are. */
export function expandProgram(p: RawProgram): Program[] {
  if (p.kind !== 'folktale') {
    const { parts: _p, characters: _c, credits: _cr, genre: _g, ...rest } = p
    return [{ ...(rest as Omit<Program, 'seconds'>), source: { name: p.source.name, url: p.source.url }, seconds: p.seconds ?? (p.scenes?.length ?? 0) * (p.sceneSeconds ?? 0) }]
  }
  const parts = p.parts ?? []
  return parts.map((part, i) => ({
    id: parts.length > 1 ? `${p.id}-p${i + 1}` : p.id,
    kind: 'folktale' as const,
    title: parts.length > 1 ? `${p.title} (${part.title})` : p.title,
    source: { name: p.source.name, url: p.source.url },
    seconds: part.seconds,
    summary: p.summary,
    folktale: {
      workId: p.id.slice(2), part: i + 1, partCount: parts.length, partTitle: part.title,
      author: p.source.author ?? '', authorDeathYear: p.source.authorDeathYear ?? 0, aozoraCardUrl: p.source.aozoraCardUrl ?? '', credits: p.credits ?? '',
    },
  }))
}

export const PROGRAMS: Program[] = (raw.programs as unknown as RawProgram[]).flatMap(expandProgram)

/** The line under a folktale: author, Aozora Bunko, and who translated and narrated it. */
export function folktaleCredit(f: FolktaleInfo) {
  return `Original: ${f.author} (died ${f.authorDeathYear}, public domain), from Aozora Bunko. Translated and narrated by AI.`
}

/** Only these hosts are allowed as sources (official AWS and Kiro). */
export const OFFICIAL_HOSTS = ['aws.amazon.com', 'docs.aws.amazon.com', 'kiro.dev']

export const programAt = (cursor: number) => PROGRAMS[((cursor % PROGRAMS.length) + PROGRAMS.length) % PROGRAMS.length]
export const upcoming = (cursor: number, n: number) => Array.from({ length: n }, (_, i) => programAt(cursor + i))

export function formatTime(totalSeconds: number) {
  const s = Math.max(0, Math.round(totalSeconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** Which scene of an article program is on screen after `elapsedMs`. */
export function sceneIndexAt(p: Program, elapsedMs: number) {
  if (!p.scenes || !p.sceneSeconds) return 0
  return Math.min(p.scenes.length - 1, Math.max(0, Math.floor(elapsedMs / (p.sceneSeconds * 1000))))
}

export const embedUrl = (youtubeId: string) =>
  `https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&mute=1&rel=0&hl=en&playsinline=1&enablejsapi=1`
