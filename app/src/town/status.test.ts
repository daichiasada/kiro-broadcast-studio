import { describe, expect, it } from 'vitest'
import type { Block } from '../useChannel'
import type { Job } from '../useCmPipeline'
import type { LibCm } from '../cmScheduler'
import type { ProductionJob, JobPhase } from '../useProduction'
import type { Program } from '../programs'
import { MAX_LINE, SIGN_MAX, signText, statusLines, type StatusInput } from './status'

const program = (title: string): Program => ({ id: 'p', kind: 'article', title, source: { name: 's', url: 'u' }, seconds: 60, summary: '' })
const cm = (headline: string, n = 1, plays = 0): LibCm =>
  ({ id: 1, seconds: 15, items: Array.from({ length: n }, () => ({ headline })), plays, deliveredAt: 0 }) as unknown as LibCm
const base: StatusInput = { block: null, spot: null, upNext: null, job: null, prodJob: null }
const lines = (p: Partial<StatusInput>) => statusLines({ ...base, ...p })

const HYPE = /revolutionary|game-changer|game-changing|seamless|effortless|blazing|magic|best-ever|unleash|supercharge/i
const check = (l: string[]) => {
  expect(l).toHaveLength(3)
  expect(l[0].startsWith('On air:')).toBe(true)
  expect(l[1].startsWith('Next break:')).toBe(true)
  expect(l[2].startsWith('Agency:')).toBe(true)
  for (const s of l) {
    expect(s.length).toBeLessThanOrEqual(MAX_LINE)
    expect(s).not.toMatch(HYPE)
  }
}

describe('statusLines on-air line', () => {
  const cases: [string, Block | null, string][] = [
    ['none', null, 'On air: Stand by'],
    ['stand-by', { type: 'standby' }, 'On air: Stand by'],
    ['resuming', { type: 'standby', resuming: true }, 'On air: Stand by, back soon'],
    ['program', { type: 'program', program: program('Intro to Kiro'), startedAt: 0, endsAt: 1 }, 'On air: Intro to Kiro'],
    ['CM break', { type: 'break' }, 'On air: CM break'],
    ['news', { type: 'news', event: {} as never, scenes: [], startedAt: 0 }, 'On air: Breaking news'],
  ]
  it.each(cases)('%s', (_n, block, text) => {
    const l = lines({ block })
    expect(l[0]).toBe(text)
    check(l)
  })
  it('shortens a very long program title', () => {
    const l = lines({ block: { type: 'program', program: program('x'.repeat(200)), startedAt: 0, endsAt: 1 } })
    expect(l[0]).toHaveLength(MAX_LINE)
    expect(l[0].endsWith('...')).toBe(true)
  })
})

describe('statusLines next break line', () => {
  it('says no CM waiting', () => expect(lines({})[1]).toBe('Next break: no CM waiting'))
  it('shows the CM title and play number', () => expect(lines({ upNext: cm('New Kiro CLI') })[1]).toBe('Next break: New Kiro CLI (1/3)'))
  it('shortens a long CM title and keeps the play number', () => {
    const l = lines({ upNext: cm('y'.repeat(200), 3, 2) })
    expect(l[1]).toHaveLength(MAX_LINE)
    expect(l[1].endsWith('... (3/3)')).toBe(true)
  })
})

describe('statusLines agency and production line', () => {
  const agency: Job['phase'][] = ['gathering', 'writing', 'producing', 'delivering']
  const prod: JobPhase[] = ['researching', 'planning', 'producing', 'delivering', 'resting']
  it('has a phrase when idle', () => expect(lines({})[2]).toBe('Agency: waiting · Production: getting ready'))
  it.each(agency)('agency phase %s', (phase) => {
    const l = lines({ job: { phase, items: [] } })
    expect(l[2]).not.toContain('waiting')
    check(l)
  })
  it.each(prod)('production phase %s', (phase) => {
    const prodJob: ProductionJob = { phase, program: null }
    const l = lines({ prodJob })
    expect(l[2]).not.toContain('getting ready')
    check(l)
  })
  it('every combination fits', () => {
    for (const a of agency) for (const p of prod) check(lines({ job: { phase: a, items: [] }, prodJob: { phase: p, program: null } }))
  })
})

describe('signText (the On air sign above the station)', () => {
  it('keeps short lines as they are, with the state in words', () => {
    for (const line of ['On air: Stand by', 'On air: CM break', 'On air: Breaking news']) expect(signText(line)).toBe(line)
  })
  it('cuts a long program title, keeps the "On air:" start and stays within SIGN_MAX', () => {
    const t = signText(lines({ block: { type: 'program', program: program('z'.repeat(200)), startedAt: 0, endsAt: 1 } })[0])
    expect(t).toHaveLength(SIGN_MAX)
    expect(t.startsWith('On air: ')).toBe(true)
    expect(t.endsWith('...')).toBe(true)
  })
})
