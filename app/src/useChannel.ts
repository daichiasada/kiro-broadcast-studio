import { useCallback, useEffect, useRef, useState } from 'react'
import { backend, fire } from './backend'
import { formatTime, programAt, upcoming, type Program, PROGRAMS } from './programs'
import type { KiroRuntime } from './state/kiroMachine'

const CURSOR_KEY = 'kbs.programCursor'
/** If a video never reports that it ended, move on this long after its real length. */
const VIDEO_GRACE_MS = 20000

export type Block =
  | { type: 'program'; program: Program; startedAt: number; endsAt: number }
  | { type: 'break' }

type SetKiro = (slug: string, patch: Partial<KiroRuntime>) => void

/**
 * The channel: program, then a commercial break (if a CM is waiting), then the next program.
 * Programs play in real time. "Skip to the next break" ends the current program at once.
 */
export function useChannel(
  enabled: boolean,
  setKiro: SetKiro,
  playBreak: (onDone: () => void) => boolean,
) {
  const [block, setBlock] = useState<Block | null>(null)
  const [cursor, setCursor] = useState(() => Number(localStorage.getItem(CURSOR_KEY) ?? 0) || 0)
  const [sceneIndex, setSceneIndex] = useState(0)
  const [bubbles, setBubbles] = useState<Record<string, string>>({})
  const [now, setNow] = useState(() => Date.now())
  const timers = useRef<number[]>([])
  const cursorRef = useRef(cursor)
  const blockRef = useRef<Block | null>(null)
  const startedRef = useRef(false)
  const playBreakRef = useRef(playBreak)
  playBreakRef.current = playBreak

  const later = useCallback((ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms))
  }, [])
  const clearProgramTimers = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
  }
  const say = useCallback((slug: string, text: string | null) => {
    setBubbles((b) => {
      const next = { ...b }
      if (text) next[slug] = text
      else delete next[slug]
      return next
    })
  }, [])
  const put = (b: Block | null) => {
    blockRef.current = b
    setBlock(b)
  }

  // Both functions call each other, so they live in a ref.
  const api = useRef<{ startProgram: () => void; endProgram: (id: string) => void }>({
    startProgram: () => {},
    endProgram: () => {},
  })

  api.current.startProgram = () => {
    const program = programAt(cursorRef.current)
    cursorRef.current += 1
    localStorage.setItem(CURSOR_KEY, String(cursorRef.current))
    setCursor(cursorRef.current)
    const startedAt = Date.now()
    const endsAt = startedAt + program.seconds * 1000 + (program.kind === 'video' ? VIDEO_GRACE_MS : 0)
    put({ type: 'program', program, startedAt, endsAt })
    setSceneIndex(0)
    setNow(startedAt)

    say('master_control', `On air now: "${program.title}"`)
    later(5000, () => say('master_control', null))
    if (program.kind === 'article') {
      setKiro('program_creator', { state: 'work' })
      say('program_creator', 'Welcome to the show! Today I will walk you through an official post.')
      later(5000, () => say('program_creator', null))
      later(5000, () => setKiro('program_creator', { state: 'idle' }))
      // Scenes advance in real time.
      const n = program.scenes?.length ?? 0
      for (let i = 1; i < n; i++) later(i * (program.sceneSeconds ?? 0) * 1000, () => setSceneIndex(i))
      later(program.seconds * 1000, () => api.current.endProgram(program.id))
    } else {
      // A video normally reports "ended" by itself. This timer is the fallback.
      later(program.seconds * 1000 + VIDEO_GRACE_MS, () => api.current.endProgram(program.id))
    }
    fire(backend().from('events').insert({ type: 'program_aired', payload: { program: program.id, kind: program.kind, seconds: program.seconds } }))
  }

  api.current.endProgram = (id) => {
    const cur = blockRef.current
    if (!cur || cur.type !== 'program' || cur.program.id !== id) return // already ended or skipped
    clearProgramTimers()
    put({ type: 'break' })
    // A CM waits? Then the break runs. If not, straight to the next program.
    const aired = playBreakRef.current(() => api.current.startProgram())
    if (!aired) api.current.startProgram()
  }

  // Start the channel once the station is ready.
  useEffect(() => {
    if (!enabled || startedRef.current) return
    startedRef.current = true
    api.current.startProgram()
  }, [enabled])

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  // Clock for the countdowns, only while a program is on.
  const onProgram = block?.type === 'program'
  useEffect(() => {
    if (!onProgram) return
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [onProgram])

  const skipToBreak = useCallback(() => {
    const cur = blockRef.current
    if (cur?.type === 'program') api.current.endProgram(cur.program.id)
  }, [])

  /** Called by the video player when YouTube says the video ended. */
  const videoEnded = useCallback((id: string) => api.current.endProgram(id), [])

  // Shows the real length of the program, not the grace period added for videos.
  const remaining =
    block?.type === 'program' ? formatTime(block.program.seconds - (now - block.startedAt) / 1000) : null

  return {
    block,
    sceneIndex,
    guide: upcoming(cursor, Math.min(3, PROGRAMS.length)),
    now,
    remaining,
    bubbles,
    skipToBreak,
    videoEnded,
  }
}
