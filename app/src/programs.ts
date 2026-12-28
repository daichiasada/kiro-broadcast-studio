import raw from '../shared/programs.json'

export interface Scene { title: string; text: string }
export interface Program {
  id: string
  kind: 'video' | 'article'
  title: string
  source: { name: string; url: string }
  /** Length in seconds. Videos use the real length. Articles are scenes x sceneSeconds. */
  seconds: number
  summary: string
  youtubeId?: string
  scenes?: Scene[]
  sceneSeconds?: number
}

type RawProgram = Omit<Program, 'seconds'> & { seconds?: number }

export const PROGRAMS: Program[] = (raw.programs as unknown as RawProgram[]).map((p) => ({
  ...p,
  seconds: p.seconds ?? (p.scenes?.length ?? 0) * (p.sceneSeconds ?? 0),
}))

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
