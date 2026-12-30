import { describe, expect, it } from 'vitest'
import { pickNext, type LibCm } from './cmScheduler'
import type { Program } from './programs'
import { planNext, type LibProgram } from './programScheduler'
import { MAX_ROWS, NEWS_FLASH_RULE, buildRunSheet, endOfTokyoDay, formatJst } from './runSheet'
import type { Block } from './useChannel'
import type { HealthEvent } from './health'

const prog = (id: string, seconds = 600, kind: Program['kind'] = 'video'): Program => ({
  id, kind, title: `Title ${id}`, source: { name: 's', url: 'https://kiro.dev' }, seconds, summary: '',
})
const lp = (id: string, seconds = 600, kind: Program['kind'] = 'video', plays = 0, at = 0): LibProgram => ({
  program: prog(id, seconds, kind), plays, deliveredAt: at,
})
const cm = (id: number, plays = 0): LibCm => ({
  id, seconds: 15, plays, deliveredAt: id,
  items: [{ id: `u${id}`, product: 'Kiro', headline: `Headline ${id}`, blurb: '', source: '', asOf: '' }],
})

// 2026-12-29 03:00 UTC = 12:00 JST
const NOON_JST = Date.UTC(2026, 11, 29, 3, 0, 0)
const MIDNIGHT_JST = Date.UTC(2026, 11, 29, 15, 0, 0)

describe('endOfTokyoDay / formatJst', () => {
  it('is 24:00 JST, not 24:00 UTC', () => {
    expect(endOfTokyoDay(NOON_JST)).toBe(MIDNIGHT_JST)
    // 16:00 UTC is already 01:00 JST of the next Tokyo day
    expect(endOfTokyoDay(Date.UTC(2026, 11, 29, 16, 0, 0))).toBe(MIDNIGHT_JST + 24 * 3600 * 1000)
  })
  it('formats in Tokyo time', () => {
    expect(formatJst(NOON_JST)).toBe('12:00')
    expect(formatJst(Date.UTC(2026, 11, 29, 16, 5, 0))).toBe('01:05')
  })
})

describe('buildRunSheet', () => {
  it('shows one stand-by row when no program has been delivered', () => {
    const rows = buildRunSheet({ programLibrary: [], cmLibrary: [cm(1)], block: null, nowMs: NOON_JST })
    expect(rows).toEqual([{ kind: 'standby', startMs: NOON_JST, reason: 'no program delivered yet', preempted: false }])
  })

  it('has no break rows when there is no CM', () => {
    const rows = buildRunSheet({ programLibrary: [lp('a'), lp('b')], cmLibrary: [], block: null, nowMs: NOON_JST })
    expect(rows.length).toBeGreaterThan(2)
    expect(rows.every((r) => r.kind === 'program')).toBe(true)
  })

  it('has no break rows when every CM is retired', () => {
    const rows = buildRunSheet({ programLibrary: [lp('a'), lp('b')], cmLibrary: [cm(1, 3)], block: null, nowMs: NOON_JST })
    expect(rows.some((r) => r.kind === 'break')).toBe(false)
  })

  it('alternates program and break in time order, with the same picks as the live rules', () => {
    const programLibrary = [lp('a', 600, 'video', 0, 1), lp('b', 600, 'article', 0, 2), lp('c', 600, 'video', 1, 3)]
    const cmLibrary = [cm(1), cm(2, 1)]
    const rows = buildRunSheet({ programLibrary, cmLibrary, block: null, nowMs: NOON_JST })
    for (let i = 1; i < rows.length; i++) expect(rows[i].startMs).toBeGreaterThan(rows[i - 1].startMs)
    expect(rows[0].kind).toBe('program')
    expect(rows[1].kind).toBe('break')
    expect(rows[2].kind).toBe('program')
    const programs = rows.filter((r) => r.kind === 'program').slice(0, 3).map((r) => (r.kind === 'program' ? r.programId : ''))
    expect(programs).toEqual(planNext(programLibrary, null, null, 3).map((p) => p.id))
    const firstBreak = rows[1]
    expect(firstBreak.kind === 'break' && firstBreak.cmId).toBe(pickNext(cmLibrary, null)?.id)
    expect(firstBreak.kind === 'break' && firstBreak.title).toBe('Headline 1')
  })

  it('puts the program on air first and starts the plan after it ends', () => {
    const p = prog('live', 300)
    const block: Block = { type: 'program', program: p, startedAt: NOON_JST - 60_000, endsAt: NOON_JST + 240_000 }
    const rows = buildRunSheet({ programLibrary: [lp('live', 300, 'video', 1), lp('b', 300, 'article')], cmLibrary: [cm(1)], block, nowMs: NOON_JST })
    expect(rows[0]).toMatchObject({ kind: 'program', programId: 'live', onAir: true, startMs: NOON_JST - 60_000 })
    expect(rows[1]).toMatchObject({ kind: 'break', startMs: NOON_JST + 240_000 })
    expect(rows[2]).toMatchObject({ kind: 'program', programId: 'b', onAir: false, startMs: NOON_JST + 255_000 })
  })

  it('gives each break an integer ms offset equal to the length of the program before it', () => {
    const rows = buildRunSheet({ programLibrary: [lp('a', 421), lp('b', 333, 'article')], cmLibrary: [cm(1), cm(2)], block: null, nowMs: NOON_JST })
    const breaks = rows.filter((r) => r.kind === 'break')
    expect(breaks.length).toBeGreaterThan(0)
    rows.forEach((r, i) => {
      if (r.kind !== 'break') return
      const before = rows[i - 1]
      expect(Number.isInteger(r.offsetMs)).toBe(true)
      expect(before.kind === 'program' && r.offsetMs).toBe(before.kind === 'program' ? before.seconds * 1000 : -1)
    })
  })

  it('does not use up CM plays past MAX_PLAYS in the plan', () => {
    const rows = buildRunSheet({ programLibrary: [lp('a', 60), lp('b', 60, 'article')], cmLibrary: [cm(1, 2)], block: null, nowMs: NOON_JST })
    expect(rows.filter((r) => r.kind === 'break')).toHaveLength(1)
  })

  it('ends at 24:00 JST and stops near midnight', () => {
    const now = MIDNIGHT_JST - 20 * 60_000
    const rows = buildRunSheet({ programLibrary: [lp('a', 600), lp('b', 600, 'article')], cmLibrary: [cm(1)], block: null, nowMs: now })
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.every((r) => r.startMs < MIDNIGHT_JST)).toBe(true)
    // the next program after the last row would start at or after midnight
    expect(rows.at(-1)!.startMs + 1).toBeLessThan(MIDNIGHT_JST)
    const full = buildRunSheet({ programLibrary: [lp('a', 600)], cmLibrary: [], block: null, nowMs: now })
    expect(full).toHaveLength(2)
  })

  it('uses the Tokyo day, not the UTC day', () => {
    // 16:00 UTC Dec 29 = 01:00 JST Dec 30: plan runs to 24:00 JST Dec 30 (15:00 UTC)
    const now = Date.UTC(2026, 11, 29, 16, 0, 0)
    const rows = buildRunSheet({ programLibrary: [lp('a', 3600)], cmLibrary: [], block: null, nowMs: now })
    const end = Date.UTC(2026, 11, 30, 15, 0, 0)
    expect(rows.at(-1)!.startMs).toBeLessThan(end)
    expect(rows.at(-1)!.startMs + 3600_000).toBeGreaterThanOrEqual(end - 3600_000)
    expect(rows.length).toBe(23)
  })

  it('caps the number of rows', () => {
    const rows = buildRunSheet({ programLibrary: [lp('a', 1), lp('b', 1, 'article')], cmLibrary: [], block: null, nowMs: NOON_JST })
    expect(rows).toHaveLength(MAX_ROWS)
  })

  it('shows a resuming stand-by row first after a news flash', () => {
    const rows = buildRunSheet({ programLibrary: [lp('a')], cmLibrary: [], block: { type: 'standby', resuming: true }, nowMs: NOON_JST })
    expect(rows[0]).toMatchObject({ kind: 'standby', reason: 'resuming' })
    expect(rows[1]).toMatchObject({ kind: 'program', programId: 'a' })
  })

  it('never produces a news row and does not predict a flash', () => {
    const rows = buildRunSheet({ programLibrary: [lp('a'), lp('b', 600, 'article')], cmLibrary: [cm(1)], block: null, nowMs: NOON_JST })
    expect(rows.every((r) => ['program', 'break', 'standby'].includes(r.kind))).toBe(true)
    expect(rows.some((r) => r.preempted)).toBe(false)
    expect(NEWS_FLASH_RULE).toMatch(/pre-empts/)
  })

  it('marks the current slot as pre-empted while a news flash is on air', () => {
    const block: Block = { type: 'news', event: {} as HealthEvent, scenes: [], startedAt: NOON_JST }
    const rows = buildRunSheet({ programLibrary: [lp('a'), lp('b', 600, 'article')], cmLibrary: [cm(1)], block, nowMs: NOON_JST })
    expect(rows[0].preempted).toBe(true)
    expect(rows.slice(1).some((r) => r.preempted)).toBe(false)
    expect(rows.every((r) => (r.kind as string) !== 'news')).toBe(true)
  })

  it('is deterministic and does not change its inputs', () => {
    const programLibrary = [lp('a'), lp('b', 600, 'article')]
    const cmLibrary = [cm(1)]
    const snap = JSON.stringify([programLibrary, cmLibrary])
    const a = buildRunSheet({ programLibrary, cmLibrary, block: null, nowMs: NOON_JST })
    const b = buildRunSheet({ programLibrary, cmLibrary, block: null, nowMs: NOON_JST })
    expect(a).toEqual(b)
    expect(JSON.stringify([programLibrary, cmLibrary])).toBe(snap)
  })
})
