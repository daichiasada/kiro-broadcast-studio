import { useCallback, useEffect, useRef, useState } from 'react'
import { backend, fire } from './backend'
import { formatTime, type Program } from './programs'

const VIDEO_GRACE_MS = 20000 // if a video never reports that it ended, move on this long after its real length

export type Block =
  | { type: 'standby' }
  | { type: 'program'; program: Program; startedAt: number; endsAt: number }
  | { type: 'break' }

interface ProductionApi {
  pick: () => Program | null
  markAired: (p: Program) => number
  sendReport: (p: Program, playNo: number) => void
  /** Changes when a new program is delivered, so a stand-by channel can start. */
  delivered: number
}

/**
 * The channel: the station (Programming Kiro) picks a program from its library,
 * then a commercial break (if a CM is waiting), then the next program.
 * With no program delivered yet it shows a stand-by screen.
 * Programs play in real time. "Skip to the next break" ends the current program at once.
 */
export function useChannel(
  enabled: boolean,
  production: ProductionApi,
  playBreak: (onDone: () => void) => boolean,
  say: (slug: string, text: string | null) => void,
) {
  const [block, setBlock] = useState<Block | null>(null)
  const [sceneIndex, setSceneIndex] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  const timers = useRef<number[]>([])
  const blockRef = useRef<Block | null>(null)
  const blockPlay = useRef(1) // which airing the current program is
  const prodRef = useRef(production)
  prodRef.current = production
  const playBreakRef = useRef(playBreak)
  playBreakRef.current = playBreak
  const sayRef = useRef(say)
  sayRef.current = say

  const later = useCallback((ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms))
  }, [])
  const put = (b: Block | null) => {
    blockRef.current = b
    setBlock(b)
  }

  const api = useRef<{ next: () => void; end: (id: string) => void }>({ next: () => {}, end: () => {} })

  /** The station picks the next program. With none delivered, it stands by. */
  api.current.next = () => {
    const program = prodRef.current.pick()
    if (!program) {
      put({ type: 'standby' })
      return
    }
    const playNo = prodRef.current.markAired(program)
    const startedAt = Date.now()
    const endsAt = startedAt + program.seconds * 1000 + (program.kind === 'video' ? VIDEO_GRACE_MS : 0)
    put({ type: 'program', program, startedAt, endsAt })
    setSceneIndex(0)
    setNow(startedAt)

    sayRef.current('producer', `I picked "${program.title}" for this slot.`)
    later(5000, () => sayRef.current('producer', null))
    sayRef.current('master_control', `On air now: "${program.title}"`)
    later(5000, () => sayRef.current('master_control', null))

    if (program.kind === 'article') {
      const n = program.scenes?.length ?? 0
      for (let i = 1; i < n; i++) later(i * (program.sceneSeconds ?? 0) * 1000, () => setSceneIndex(i))
      later(program.seconds * 1000, () => api.current.end(program.id))
    } else {
      later(program.seconds * 1000 + VIDEO_GRACE_MS, () => api.current.end(program.id)) // fallback timer
    }
    // The report goes back when this airing ends, see end().
    fire(backend().from('events').insert({ type: 'program_aired', payload: { program: program.id, kind: program.kind, seconds: program.seconds, play: playNo } }))
    blockPlay.current = playNo
  }
  api.current.end = (id) => {
    const cur = blockRef.current
    if (!cur || cur.type !== 'program' || cur.program.id !== id) return // already ended or skipped
    timers.current.forEach(clearTimeout)
    timers.current = []
    const program = cur.program
    prodRef.current.sendReport(program, blockPlay.current)
    put({ type: 'break' })
    // A CM waits? Then the break runs. If not, straight to the next program.
    const aired = playBreakRef.current(() => api.current.next())
    if (!aired) api.current.next()
  }

  // Start once the station is ready, and again when a program arrives while standing by.
  useEffect(() => {
    if (!enabled) return
    const cur = blockRef.current
    if (!cur || cur.type === 'standby') api.current.next()
  }, [enabled, production.delivered])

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
    if (cur?.type === 'program') api.current.end(cur.program.id)
  }, [])

  /** Called by the video player when YouTube says the video ended. */
  const videoEnded = useCallback((id: string) => api.current.end(id), [])

  // Shows the real length of the program, not the grace period added for videos.
  const remaining =
    block?.type === 'program' ? formatTime(block.program.seconds - (now - block.startedAt) / 1000) : null

  return { block, sceneIndex, remaining, skipToBreak, videoEnded }
}
