import { describe, expect, it } from 'vitest'
import sample from '../test/folktale-sample.json'
import { expandProgram, type Program, type RawProgram } from './programs'
import { pickProgram, planNext, type LibProgram } from './programScheduler'

const prog = (id: string, kind: Program['kind']): Program => ({
  id, kind, title: id, source: { name: 's', url: 'https://kiro.dev' }, seconds: 400, summary: '',
})
const lib = (id: string, kind: Program['kind'], plays = 0, at = 0): LibProgram => ({ program: prog(id, kind), plays, deliveredAt: at })

describe('pickProgram', () => {
  it('returns null when nothing has been delivered', () => {
    expect(pickProgram([], null, null)).toBeNull()
  })
  it('airs the only program again and again (reruns)', () => {
    const only = [lib('a', 'video', 5)]
    expect(pickProgram(only, 'a', 'video')?.program.id).toBe('a')
  })
  it('prefers the program aired the fewest times', () => {
    expect(pickProgram([lib('a', 'video', 2), lib('b', 'article', 0), lib('c', 'video', 1)], null, null)?.program.id).toBe('b')
  })
  it('prefers a different kind from the last one on ties', () => {
    expect(pickProgram([lib('a', 'video', 0, 1), lib('b', 'article', 0, 2)], null, 'video')?.program.id).toBe('b')
  })
  it('then takes the oldest delivery', () => {
    expect(pickProgram([lib('a', 'video', 0, 5), lib('b', 'video', 0, 1)], null, null)?.program.id).toBe('b')
  })
  it('never repeats the program that just aired when another exists', () => {
    expect(pickProgram([lib('a', 'video', 0), lib('b', 'article', 3)], 'a', 'video')?.program.id).toBe('b')
  })
})

describe('planNext', () => {
  it('lists the next picks and alternates kinds', () => {
    const l = [lib('v1', 'video', 0, 1), lib('a1', 'article', 0, 2), lib('v2', 'video', 0, 3), lib('a2', 'article', 0, 4)]
    const plan = planNext(l, null, null, 4).map((p) => p.id)
    expect(plan).toEqual(['v1', 'a1', 'v2', 'a2'])
  })
  it('does not run past what exists and can repeat after a full round', () => {
    expect(planNext([lib('a', 'video')], null, null, 3).map((p) => p.id)).toEqual(['a', 'a', 'a'])
    expect(planNext([], null, null, 3)).toEqual([])
  })
})

describe('folktale parts', () => {
  const parts = expandProgram(structuredClone(sample) as unknown as RawProgram)
  const asLib = (plays = 0) => parts.map((p, i) => ({ program: p, plays, deliveredAt: i }))

  it('airs each part as its own program, in order, with its own length', () => {
    const plan = planNext(asLib(), null, null, 2)
    expect(plan.map((p) => p.id)).toEqual(['f-628-p1', 'f-628-p2'])
    expect(plan.map((p) => p.seconds)).toEqual([750, 600])
  })
  it('never repeats the part that just aired and mixes with other kinds', () => {
    const l = [...asLib(), lib('v1', 'video', 0, 10)]
    expect(pickProgram(l, 'f-628-p1', 'folktale')?.program.id).toBe('v1')
    expect(pickProgram(asLib(), 'f-628-p1', 'folktale')?.program.id).toBe('f-628-p2')
  })
})
