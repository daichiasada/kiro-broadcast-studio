import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { backend, fire } from './backend'
import { buildScenes, pickUpdates, type Scene, type SpotSeconds, type Update } from './cmSpot'
import { MAX_PLAYS, isActive, pickNext, type LibCm } from './cmScheduler'
import type { RunOptions } from './useEvents'
import type { EventType } from './events'
import type { KiroState } from './catalog'
import type { KiroRuntime } from './state/kiroMachine'

export const CREATE_MS: Record<SpotSeconds, number> = { 15: 5000, 30: 8000 }
export const DELIVER_MS = 3500
export const REPORT_MS = 3000
const CURSOR_KEY = 'kbs.cmCursor'

export interface Job { phase: 'creating' | 'delivering'; seconds: SpotSeconds; items: Update[] }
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
export function useCmPipeline(setKiro: SetKiro, setKiroIf: SetKiroIf, runEvent: RunEvent) {
  const [job, setJob] = useState<Job | null>(null)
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
    setKiroIf('cm_creator', 'happy', { state: 'idle' })
    for (const v of VIEWERS) setKiroIf(v, 'happy', { state: 'idle' })
    setKiroIf('master_control', 'work', { state: 'idle' })
    setKiroIf('gateway', 'work', { state: 'idle' })
    return true
  }, [setKiroIf])

  const requestCm = useCallback(
    (seconds: SpotSeconds) => {
      if (jobRef.current) return
      jobRef.current = true
      const cursor = Number(localStorage.getItem(CURSOR_KEY) ?? 0) || 0
      const items = pickUpdates(seconds === 30 ? 3 : 1, cursor)
      localStorage.setItem(CURSOR_KEY, String(cursor + items.length))

      setJob({ phase: 'creating', seconds, items })
      setKiro('cm_creator', { state: 'work' })
      say('cm_creator', 'Checking the latest AWS and Kiro news...')

      later(CREATE_MS[seconds], () => {
        setJob({ phase: 'delivering', seconds, items })
        setKiro('cm_creator', { state: 'idle' })
        say('cm_creator', 'The CM is ready. Sending it to the station!')
        setKiro('gateway', { state: 'work' })
        say('gateway', 'Receiving a CM file from the ad agency.')

        later(DELIVER_MS, () => {
          setJob(null)
          jobRef.current = false
          say('cm_creator', null)
          say('gateway', null)
          setKiro('gateway', { state: 'idle' })
          setLib([...libRef.current, { id: Date.now(), seconds, items, plays: 0, deliveredAt: Date.now() }])
          // The station reacts. Skipped quietly if another event is playing.
          void runEvent('add_cm_slot', { updateId: items[0].id, payload: { seconds, update_ids: items.map((u) => u.id) } })
        })
      })
    },
    [later, runEvent, say, setKiro],
  )

  return { reports, reportFlying, job, library, upNext, spot, bubbles, requestCm, playBreak, cancelBreak, shelf: library.filter(isActive).length }
}
