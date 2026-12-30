import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { backend, fire } from './backend'
import type { KiroState } from './catalog'
import { PROGRAMS, type Program } from './programs'
import { pickProgram, planNext, type LibProgram } from './programScheduler'
import type { KiroRuntime } from './state/kiroMachine'
import { record } from './useActivity'

/** Demo-time steps (a real production takes weeks). */
export const RESEARCH_MS = 3000
export const PLAN_MS = 2000
export const PRODUCE_MS = { video: 2000, article: 4000 }
export const DELIVER_PROGRAM_MS = 3000
const PAUSE_BETWEEN_MS = 25000
const CURSOR_KEY = 'kbs.programCursor'
export const REPORT_PROGRAM_MS = 3000

export type JobPhase = 'researching' | 'planning' | 'producing' | 'delivering' | 'resting'
export interface ProductionJob { phase: JobPhase; program: Program | null }
export interface ProgramReport { id: number; title: string; playNo: number; at: number }

type SetKiro = (slug: string, patch: Partial<KiroRuntime>) => void
type SetKiroIf = (slug: string, from: KiroState, patch: Partial<KiroRuntime>) => void

/**
 * The production company works on its own: research, plan, produce, deliver.
 * Delivered programs go into the station's library. The station only decides which one airs and when.
 */
export function useProduction(enabled: boolean, setKiro: SetKiro, setKiroIf: SetKiroIf) {
  const [job, setJob] = useState<ProductionJob | null>(null)
  const [library, setLibrary] = useState<LibProgram[]>([])
  const [reports, setReports] = useState<ProgramReport[]>([])
  const [reportFlying, setReportFlying] = useState(false)
  const [bubbles, setBubbles] = useState<Record<string, string>>({})
  const [lastAired, setLastAired] = useState<{ id: string | null; kind: Program['kind'] | null }>({ id: null, kind: null })
  const timers = useRef<number[]>([])
  const libRef = useRef<LibProgram[]>([])
  const lastRef = useRef<{ id: string | null; kind: Program['kind'] | null }>({ id: null, kind: null })
  const startedRef = useRef(false)
  const nextIndexRef = useRef(Number(localStorage.getItem(CURSOR_KEY) ?? 0) || 0)
  const deliveredCountRef = useRef(0)

  const later = useCallback((ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms))
  }, [])
  const say = useCallback((slug: string, text: string | null) => {
    setBubbles((b) => {
      const next = { ...b }
      if (text) next[slug] = text
      else delete next[slug]
      return next
    })
  }, [])
  const setLib = (lib: LibProgram[]) => {
    libRef.current = lib
    setLibrary(lib)
  }

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const produceNext = useCallback(() => {
    if (deliveredCountRef.current >= PROGRAMS.length) {
      setJob(null)
      return
    }
    const program = PROGRAMS[nextIndexRef.current % PROGRAMS.length]
    nextIndexRef.current += 1
    localStorage.setItem(CURSOR_KEY, String(nextIndexRef.current % PROGRAMS.length))

    record('program_creator', 'decision', 'Research: reading official AWS and Kiro sources.')
    setJob({ phase: 'researching', program: null })
    setKiro('program_creator', { state: 'work' })
    say('program_creator', 'Researching official AWS and Kiro sources...')

    later(RESEARCH_MS, () => {
      record('program_creator', 'decision', `Plan: ${program.kind === 'video' ? 'air an official video, with credit' : 'retell an official post as a talk show'}.`, { ref: program.id })
      setJob({ phase: 'planning', program })
      say('program_creator', program.kind === 'video' ? 'Plan: air an official video, with credit.' : 'Plan: a talk show that retells an official post.')
      later(PLAN_MS, () => {
        record('program_creator', 'decision', `Produce: preparing "${program.title}".`, { ref: program.id })
        setJob({ phase: 'producing', program })
        say('program_creator', program.kind === 'video' ? 'Preparing the video program...' : 'Writing the scenes in our own words...')
        later(PRODUCE_MS[program.kind], () => {
          setJob({ phase: 'delivering', program })
          say('program_creator', `"${program.title}" is ready. Sending it to the station!`)
          setKiro('gateway', { state: 'work' })
          say('gateway', 'Receiving a program from the production company.')
          later(DELIVER_PROGRAM_MS, () => {
            say('program_creator', null)
            say('gateway', null)
            setKiroIf('gateway', 'work', { state: 'idle' })
            setKiroIf('program_creator', 'work', { state: 'idle' })
            deliveredCountRef.current += 1
            record('program_creator', 'decision', `Deliver: "${program.title}" sent to the station.`, { ref: program.id })
            record('gateway', 'decision', 'Received a program from the production company.', { ref: program.id })
            setLib([...libRef.current, { program, plays: 0, deliveredAt: Date.now() }])
            const moreToMake = deliveredCountRef.current < PROGRAMS.length
            setJob(moreToMake ? { phase: 'resting', program: null } : null)
            fire(backend().from('events').insert({ type: 'program_delivered', payload: { program: program.id, kind: program.kind, seconds: program.seconds } }))
            later(PAUSE_BETWEEN_MS, produceNext)
          })
        })
      })
    })
  }, [later, say, setKiro, setKiroIf])

  // Start once the station is ready.
  useEffect(() => {
    if (!enabled || startedRef.current) return
    startedRef.current = true
    produceNext()
  }, [enabled, produceNext])

  /** The station's choice for the next program (null while nothing has been delivered). */
  const pick = useCallback((): Program | null => {
    const l = pickProgram(libRef.current, lastRef.current.id, lastRef.current.kind)
    return l ? l.program : null
  }, [])

  /** Called by the channel when a program goes on air. Returns which airing this is (1 = first). */
  const markAired = useCallback((program: Program): number => {
    const cur = libRef.current.find((l) => l.program.id === program.id)
    const playNo = (cur?.plays ?? 0) + 1
    setLib(libRef.current.map((l) => (l.program.id === program.id ? { ...l, plays: playNo } : l)))
    lastRef.current = { id: program.id, kind: program.kind }
    setLastAired(lastRef.current)
    record('producer', 'decision', `Picked "${program.title}": ${playNo === 1 ? 'first airing' : `airing ${playNo}`}, fewest plays first.`, { ref: program.id })
    setKiro('program_creator', { state: 'happy' })
    say('program_creator', 'Our show is on air!')
    later(5000, () => say('program_creator', null))
    later(5000, () => setKiroIf('program_creator', 'happy', { state: 'idle' }))
    return playNo
  }, [later, say, setKiro, setKiroIf])

  /** An emergency cut the program off. It does not count as aired. */
  const cancelAired = useCallback((program: Program) => {
    setLib(libRef.current.map((l) => (l.program.id === program.id ? { ...l, plays: Math.max(0, l.plays - 1) } : l)))
    if (lastRef.current.id === program.id) {
      lastRef.current = { id: null, kind: null }
      setLastAired(lastRef.current)
    }
    record('program_creator', 'decision', `"${program.title}" was cut off for the news.`, { ref: program.id })
    say('program_creator', 'Our show was cut off for the news!')
    later(5000, () => say('program_creator', null))
  }, [later, say])

  /** After a program airs, the station reports back to the production company. */
  const sendReport = useCallback(
    (program: Program, playNo: number) => {
      record('producer', 'decision', `Sent the airing report of "${program.title}" to the production company.`, { ref: program.id })
      say('producer', 'Reporting the broadcast to the production company.')
      setReportFlying(true)
      later(REPORT_PROGRAM_MS, () => {
        setReportFlying(false)
        say('producer', null)
        setReports((r) => [...r, { id: Date.now(), title: program.title, playNo, at: Date.now() }].slice(-5))
        setKiro('program_creator', { state: 'happy' })
        say('program_creator', `Report received: "${program.title}" aired (${formatAiring(playNo)}).`)
        later(4500, () => {
          say('program_creator', null)
          setKiroIf('program_creator', 'happy', { state: 'idle' })
        })
      })
    },
    [later, say, setKiro, setKiroIf],
  )

  const guide = useMemo(() => planNext(library, lastAired.id, lastAired.kind, Math.min(3, library.length)), [library, lastAired])

  return { job, library, reports, reportFlying, bubbles, guide, pick, markAired, cancelAired, sendReport, say, delivered: library.length, shelf: library.length }
}

export const formatAiring = (n: number) => (n === 1 ? 'first time' : n === 2 ? 'second time' : `${n}th time`)
