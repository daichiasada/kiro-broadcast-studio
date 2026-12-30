import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { backend, fire } from './backend'
import { applyCopy, fetchCopy } from './agencyCopy'
import { buildScenes, pickUpdates, type Scene, type SpotSeconds, type Update } from './cmSpot'
import { MAX_PLAYS, isActive, pickNext, type LibCm } from './cmScheduler'
import type { RunOptions } from './useEvents'
import type { EventType } from './events'
import type { KiroState } from './catalog'
import type { KiroRuntime } from './state/kiroMachine'
import type { Trace } from './activity'
import { record, recordCall } from './useActivity'

/** Demo-time steps of the agency agent. */
export const GATHER_MS = 3000
export const PRODUCE_MS = 2000
export const DELIVER_MS = 3500
/** The periodic trigger: first run shortly after the station is ready, then every 5 minutes. */
export const FIRST_RUN_MS = 20_000
export const INTERVAL_MS = 300_000
/** The agency skips a run when this many CMs are still waiting in the station. */
export const STOCK_LIMIT = 4
export const REPORT_MS = 3000
const CURSOR_KEY = 'kbs.cmCursor'

export interface Job {
  phase: 'gathering' | 'writing' | 'producing' | 'delivering'
  items: Update[]
  /** Who wrote the script, known after the writing step. */
  copy?: 'bedrock' | 'fixed'
}
export interface LastRun { at: number; result: 'delivered' | 'skipped'; copy?: 'bedrock' | 'fixed' }
export interface Report {
  id: number
  seconds: SpotSeconds
  title: string
  playNo: number
  final: boolean
  at: number
}
export interface Spot {
  id: number
  cmId: number
  playNo: number
  seconds: SpotSeconds
  scenes: Scene[]
  index: number
  playing: boolean
  items: Update[]
}

type SetKiro = (slug: string, patch: Partial<KiroRuntime>) => void
type SetKiroIf = (slug: string, from: KiroState, patch: Partial<KiroRuntime>) => void
type RunEvent = (type: EventType, opts?: RunOptions) => Promise<boolean>

const VIEWERS = ['viewer1', 'viewer2', 'viewer3']

export const cmTitle = (items: { headline: string }[]) =>
  items.length > 1 ? `${items[0].headline} + ${items.length - 1} more` : items[0].headline

/**
 * The CM supply chain:
 *  1. The ad agency gathers the latest AWS and Kiro news and makes a CM.
 *  2. It delivers the CM to the station, which keeps it in its library.
 *  3. At each commercial break between programs the station (Programming Kiro) decides which CM airs.
 *     A CM can air many times (up to MAX_PLAYS).
 *  4. The CM airs on every home's TV, then the station reports back to the agency.
 * The channel (useChannel) decides when a break happens and calls playBreak.
 */
export function useCmPipeline(
  enabled: boolean,
  setKiro: SetKiro,
  setKiroIf: SetKiroIf,
  runEvent: RunEvent,
  onSource: (s: 'bedrock' | 'fallback') => void,
) {
  const [job, setJob] = useState<Job | null>(null)
  const [nextRunAt, setNextRunAt] = useState<number | null>(null)
  const [lastRun, setLastRun] = useState<LastRun | null>(null)
  const [library, setLibrary] = useState<LibCm[]>([])
  const [spot, setSpot] = useState<Spot | null>(null)
  const [reports, setReports] = useState<Report[]>([])
  const [reportFlying, setReportFlying] = useState(false)
  const [bubbles, setBubbles] = useState<Record<string, string>>({})
  const timers = useRef<number[]>([])
  const breakTimers = useRef<number[]>([]) // timers of the CM on air, so an emergency can cancel them
  const jobRef = useRef(false)
  const libRef = useRef<LibCm[]>([])
  const lastAiredRef = useRef<number | null>(null)

  const later = useCallback((ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms))
  }, [])
  const laterBreak = useCallback((ms: number, fn: () => void) => {
    breakTimers.current.push(window.setTimeout(fn, ms))
  }, [])
  const say = useCallback((slug: string, text: string | null) => {
    setBubbles((b) => {
      const next = { ...b }
      if (text) next[slug] = text
      else delete next[slug]
      return next
    })
  }, [])
  const setLib = (lib: LibCm[]) => {
    libRef.current = lib
    setLibrary(lib)
  }

  useEffect(() => () => {
    timers.current.forEach(clearTimeout)
    breakTimers.current.forEach(clearTimeout)
  }, [])

  /** The CM the station would air at the next break. Used for the schedule display. */
  const upNext = useMemo(() => pickNext(library, lastAiredRef.current), [library, spot])

  /** After airing, the station reports back to the ad agency. */
  const sendReport = (cm: LibCm, playNo: number) => {
    const title = cmTitle(cm.items)
    const final = playNo >= MAX_PLAYS
    record('producer', 'decision', `Sent the airing report of "${title}" to the ad agency (${playNo} of ${MAX_PLAYS}).`)
    say('producer', 'Reporting the broadcast to the ad agency.')
    setReportFlying(true)
    later(REPORT_MS, () => {
      setReportFlying(false)
      say('producer', null)
      setReports((r) => [...r, { id: Date.now(), seconds: cm.seconds, title, playNo, final, at: Date.now() }].slice(-5))
      // Do not interrupt the agency if it is busy making another CM.
      if (jobRef.current) return
      setKiro('cm_creator', { state: 'happy' })
      say('cm_creator', final ? `Campaign complete! "${title}" aired ${MAX_PLAYS} times.` : `Report received: "${title}" aired (${playNo} of ${MAX_PLAYS}).`)
      later(4500, () => {
        if (jobRef.current) return
        say('cm_creator', null)
        setKiro('cm_creator', { state: 'idle' })
      })
    })
  }

  /**
   * Called by the channel at a commercial break. Airs the CM the station chose and calls onDone when it ends.
   * Returns false (and does not call onDone) when there is no CM to air.
   */
  const playBreak = useCallback(
    (onDone: () => void): boolean => {
      const cm = pickNext(libRef.current, lastAiredRef.current)
      if (!cm) return false
      lastAiredRef.current = cm.id
      const playNo = cm.plays + 1
      setLib(libRef.current.map((c) => (c.id === cm.id ? { ...c, plays: playNo } : c)))

      const scenes = buildScenes(cm.seconds, cm.items)
      setSpot({ id: Date.now(), cmId: cm.id, playNo, seconds: cm.seconds, scenes, index: 0, playing: true, items: cm.items })

      record('producer', 'decision', `Picked "${cmTitle(cm.items)}" for the break: play ${playNo} of ${MAX_PLAYS}, the least aired first.`)
      record('master_control', 'decision', 'Rolling the CM now.')
      say('producer', `Break time: "${cmTitle(cm.items)}" (play ${playNo} of ${MAX_PLAYS}).`)
      later(5000, () => say('producer', null))
      setKiro('master_control', { state: 'work' })
      say('master_control', 'Rolling the CM now!')
      later(4000, () => say('master_control', null))
      setKiro('gateway', { state: 'work' })
      setKiro('cm_creator', { state: 'happy' })
      for (const v of VIEWERS) setKiro(v, { state: 'happy' })
      say('viewer2', playNo === 1 ? "Oh, I didn't know about that update!" : 'This one again! Good to know.')
      later(7000, () => say('viewer2', null))
      fire(
        backend().from('events').insert({
          type: 'cm_aired',
          payload: { seconds: cm.seconds, update_ids: cm.items.map((u) => u.id), play: playNo },
        }),
      )

      let t = 0
      scenes.forEach((sc, i) => {
        t += sc.ms
        if (i < scenes.length - 1) laterBreak(t, () => setSpot((p) => (p ? { ...p, index: i + 1 } : p)))
      })
      laterBreak(cm.seconds * 1000, () => {
        breakTimers.current = []
        setSpot((p) => (p ? { ...p, playing: false } : p))
        // Only undo what this airing set, so an incident that started meanwhile keeps its own states.
        setKiroIf('cm_creator', 'happy', { state: 'idle' })
        for (const v of VIEWERS) setKiroIf(v, 'happy', { state: 'idle' })
        setKiroIf('master_control', 'work', { state: 'idle' })
        setKiroIf('gateway', 'work', { state: 'idle' })
        sendReport(cm, playNo)
        onDone()
      })
      return true
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [later, laterBreak, say, setKiro, setKiroIf],
  )

  /** An emergency cuts the CM off. It does not count as aired and is not reported. Returns true if a CM was on air. */
  const cancelBreak = useCallback((): boolean => {
    if (breakTimers.current.length === 0) return false
    breakTimers.current.forEach(clearTimeout)
    breakTimers.current = []
    setSpot((p) => (p ? { ...p, playing: false } : p))
    const cmId = lastAiredRef.current
    if (cmId !== null) setLib(libRef.current.map((c) => (c.id === cmId ? { ...c, plays: Math.max(0, c.plays - 1) } : c)))
    lastAiredRef.current = null
    record('master_control', 'decision', 'Cut the CM off for the emergency. It does not count as aired.')
    setKiroIf('cm_creator', 'happy', { state: 'idle' })
    for (const v of VIEWERS) setKiroIf(v, 'happy', { state: 'idle' })
    setKiroIf('master_control', 'work', { state: 'idle' })
    setKiroIf('gateway', 'work', { state: 'idle' })
    return true
  }, [setKiroIf])

  /**
   * One run of the agency's agent: gather the news, write the script (Amazon Bedrock), make the 15 s and
   * the 30 s version, deliver both. It is started by the timer below, or by the demo button.
   * It skips the run when the station still has plenty of CMs waiting.
   */
  const runAgent = useCallback(async (): Promise<'busy' | 'stocked' | 'started'> => {
    if (jobRef.current) return 'busy'
    const waiting = libRef.current.filter(isActive).length
    if (waiting >= STOCK_LIMIT) {
      say('cm_creator', `The station still has ${waiting} CMs waiting. Skipping this round.`)
      later(5000, () => say('cm_creator', null))
      setLastRun({ at: Date.now(), result: 'skipped' })
      record('cm_creator', 'decision', `Skipped this round: the station still has ${waiting} CMs waiting.`)
      return 'stocked'
    }
    jobRef.current = true
    const cursor = Number(localStorage.getItem(CURSOR_KEY) ?? 0) || 0
    const picked = pickUpdates(3, cursor)
    localStorage.setItem(CURSOR_KEY, String(cursor + 3))

    record('cm_creator', 'decision', `Gathered ${picked.length} updates.`, { text: picked.map((u) => u.id).join(', ') })
    setJob({ phase: 'gathering', items: picked })
    setKiro('cm_creator', { state: 'work' })
    say('cm_creator', 'Checking the latest AWS and Kiro news...')

    later(GATHER_MS, () => {
      setJob({ phase: 'writing', items: picked })
      say('cm_creator', 'Writing the script for the 15s and 30s versions...')
      let trace: Trace | undefined
      void fetchCopy(picked.map((u) => u.id), (t) => { trace = t }).then((copy) => {
        const { items, used } = applyCopy(picked, copy)
        const source = used ? ('bedrock' as const) : ('fixed' as const)
        const ref = picked.map((u) => u.id).join(',')
        recordCall(['cm_creator'], { trace, ok: copy !== null, ref, label: 'Script request' })
        record('cm_creator', 'decision', used ? 'Script accepted: it fits the length limits.' : 'Script not used: the prepared copy is kept.', { source: used ? 'bedrock' : 'fixed', ref })
        if (used) for (const u of items) record('cm_creator', 'conversation', `${u.headline}: ${u.blurb}`, { text: `${u.headline}: ${u.blurb}`, source: 'bedrock', ref })
        onSource(used ? 'bedrock' : 'fallback')
        setJob({ phase: 'producing', items, copy: source })
        say('cm_creator', used ? 'Script written. Cutting the 15s and 30s versions...' : 'Using the prepared copy. Cutting the 15s and 30s versions...')

        later(PRODUCE_MS, () => {
          setJob({ phase: 'delivering', items, copy: source })
          setKiro('cm_creator', { state: 'idle' })
          say('cm_creator', 'Both versions are ready. Sending them to the station!')
          setKiro('gateway', { state: 'work' })
          say('gateway', 'Receiving two CM files from the ad agency.')

          later(DELIVER_MS, () => {
            setJob(null)
            jobRef.current = false
            record('cm_creator', 'decision', 'Delivered the 15s and 30s versions to the station.', { ref })
            record('gateway', 'decision', 'Received two CM files from the ad agency.', { ref })
            say('cm_creator', null)
            say('gateway', null)
            setKiro('gateway', { state: 'idle' })
            const at = Date.now()
            setLib([
              ...libRef.current,
              { id: at, seconds: 15, items: items.slice(0, 1), plays: 0, deliveredAt: at, copy: source },
              { id: at + 1, seconds: 30, items, plays: 0, deliveredAt: at + 1, copy: source },
            ])
            setLastRun({ at, result: 'delivered', copy: source })
            // The station reacts. Skipped quietly if another event is playing.
            void runEvent('add_cm_slot', { updateId: items[0].id, payload: { versions: [15, 30], update_ids: items.map((u) => u.id) } })
          })
        })
      })
    })
    return 'started'
  }, [later, onSource, runEvent, say, setKiro])

  // The periodic trigger. The latest runAgent is read through a ref so the timer never goes stale.
  const runRef = useRef(runAgent)
  runRef.current = runAgent
  const scheduledRef = useRef(false)
  useEffect(() => {
    if (!enabled || scheduledRef.current) return
    scheduledRef.current = true
    const arm = (ms: number) => {
      setNextRunAt(Date.now() + ms)
      timers.current.push(
        window.setTimeout(() => {
          void runRef.current()
          arm(INTERVAL_MS)
        }, ms),
      )
    }
    arm(FIRST_RUN_MS)
  }, [enabled])

  const runNow = useCallback(() => void runRef.current(), [])

  return { reports, reportFlying, job, library, upNext, spot, bubbles, runNow, nextRunAt, lastRun, playBreak, cancelBreak, shelf: library.filter(isActive).length }
}
