import { useCallback, useEffect, useRef, useState } from 'react'
import { backend, fire } from './backend'
import { HOME_REGION, buildBulletin, type HealthEvent, type NewsScene } from './health'
import { formatTime, type Program } from './programs'
import { record } from './useActivity'

const VIDEO_GRACE_MS = 20000 // if a video never reports that it ended, move on this long after its real length

export type Block =
  | { type: 'standby'; /** True for the short pause after an emergency. */ resuming?: boolean }
  | { type: 'program'; program: Program; startedAt: number; endsAt: number }
  | { type: 'break' }
  | { type: 'news'; event: HealthEvent; scenes: NewsScene[]; startedAt: number }

/** What the app does around an emergency news flash. */
export interface Emergency {
  /** Cuts the CM on air, if any. Returns true when one was cut. */
  cancelBreak: () => boolean
  /** t=0: the alert reaches the station (Gateway receives it). */
  onAlert: (e: HealthEvent) => void
  /** The order: Master Control orders the emergency news flash. */
  onOrder: (e: HealthEvent) => void
  /** The cut: the regular broadcast stops and the bulletin starts. */
  onStart: (e: HealthEvent) => void
  /** The bulletin is over: Master Control hands the channel back. */
  onEnd: (e: HealthEvent) => void
}

/** When, after the alert arrives, Master Control gives the order and the cut happens. */
export const ORDER_AT_MS = 1500
export const CUT_AT_MS = 3200
/** After the bulletin, a short stand-by before the regular broadcast resumes. */
export const RESUME_PAUSE_MS = 2500

interface ProductionApi {
  pick: () => Program | null
  markAired: (p: Program) => number
  cancelAired: (p: Program) => void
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
  emergency: Emergency,
) {
  const [block, setBlock] = useState<Block | null>(null)
  const [sceneIndex, setSceneIndex] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  const timers = useRef<number[]>([])
  const blockRef = useRef<Block | null>(null)
  const blockPlay = useRef(1) // which airing the current program is
  const pendingRef = useRef(false) // an emergency has been announced and has not finished
  const newsTimers = useRef<number[]>([]) // kept apart so a program ending cannot cancel the order chain
  const [newsEvent, setNewsEvent] = useState<HealthEvent | null>(null)
  const prodRef = useRef(production)
  prodRef.current = production
  const playBreakRef = useRef(playBreak)
  playBreakRef.current = playBreak
  const sayRef = useRef(say)
  sayRef.current = say
  const emergencyRef = useRef(emergency)
  emergencyRef.current = emergency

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
    record('master_control', 'decision', `On air now: "${program.title}".`, { ref: program.id })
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

  /**
   * Breaking news, in this order: the alert arrives (Gateway), Master Control orders the flash,
   * then the cut: whatever is on air stops at once, the bulletin shows, and the channel carries on as usual.
   * What was cut does not count as aired. Returns false if an emergency is already running.
   */
  const interrupt = useCallback((event: HealthEvent): boolean => {
    if (pendingRef.current || blockRef.current?.type === 'news') return false
    pendingRef.current = true
    setNewsEvent(event)
    emergencyRef.current.onAlert(event)
    newsTimers.current.push(window.setTimeout(() => emergencyRef.current.onOrder(event), ORDER_AT_MS))

    const cut = () => {
      const cur = blockRef.current
      timers.current.forEach(clearTimeout)
      timers.current = []
      if (cur?.type === 'program') prodRef.current.cancelAired(cur.program)
      if (cur?.type === 'break') emergencyRef.current.cancelBreak()
      const scenes = buildBulletin(event)
      put({ type: 'news', event, scenes, startedAt: Date.now() })
      setSceneIndex(0)
      emergencyRef.current.onStart(event)
      let t = 0
      scenes.forEach((sc, i) => {
        t += sc.ms
        if (i < scenes.length - 1) later(t, () => setSceneIndex(i + 1))
      })
      later(t, () => {
        // A short pause, so the hand-back from Master Control to Programming can be seen.
        put({ type: 'standby', resuming: true })
        pendingRef.current = false
        setNewsEvent(null)
        emergencyRef.current.onEnd(event)
        later(RESUME_PAUSE_MS, () => {
          if (blockRef.current?.type === 'standby') api.current.next()
        })
      })
      fire(
        backend().from('events').insert({
          type: 'news_flash',
          payload: { source: event.drill ? 'drill' : 'live', region: event.regionCode || HOME_REGION, service: event.service },
        }),
      )
    }
    newsTimers.current.push(window.setTimeout(cut, CUT_AT_MS))
    return true
  }, [later])

  // Start once the station is ready, and again when a program arrives while standing by.
  useEffect(() => {
    if (!enabled) return
    const cur = blockRef.current
    if (!cur || cur.type === 'standby') api.current.next()
  }, [enabled, production.delivered])

  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout)
      newsTimers.current.forEach(clearTimeout)
    },
    [],
  )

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

  return { block, sceneIndex, remaining, skipToBreak, videoEnded, interrupt, newsEvent }
}
