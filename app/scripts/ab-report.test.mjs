import { describe, expect, it } from 'vitest'
import { formatReport, parseLines, summarize, zTest } from './ab-report.mjs'

const rec = (anon, variant, event, extra = {}) => JSON.stringify({ kbs: 'ab', v: 1, t: '2025-01-01T00:00:00Z', anon, variant, event, vw: 'l', ...extra })
const fixture = [
  'START RequestId: abc',
  '2025-01-01T00:00:00Z ' + rec('a000000000000001', 'a', 'exposure'),
  rec('a000000000000001', 'a', 'exposure'),
  rec('a000000000000001', 'a', 'kiro_click', { detail: 'producer' }),
  rec('a000000000000001', 'a', 'time_bucket', { tbucket: 10 }),
  rec('a000000000000002', 'a', 'exposure'),
  rec('b000000000000001', 'b', 'exposure'),
  rec('b000000000000001', 'b', 'building_open', { detail: 'agency' }),
  rec('b000000000000001', 'b', 'drill_run'),
  rec('b000000000000001', 'b', 'time_bucket', { tbucket: 10 }),
  rec('b000000000000001', 'b', 'time_bucket', { tbucket: 30 }),
  '{"other":1}',
  '{broken json',
  '',
].join('\n')

describe('ab-report', () => {
  it('ignores non-ab and broken lines, including a log prefix', () => {
    expect(parseLines(fixture)).toHaveLength(10)
  })
  it('counts unique visitors per variant', () => {
    const s = summarize(parseLines(fixture))
    expect(s.a.visitors).toBe(2)
    expect(s.a.exposures).toBe(2)
    expect(s.a.rates.kiro_click).toBe(1)
    expect(s.a.buckets[10]).toBe(1)
    expect(s.b.visitors).toBe(1)
    expect(s.b.rates).toMatchObject({ building_open: 1, drill_run: 1, kiro_click: 0 })
    expect(s.b.buckets[30]).toBe(1)
  })
  it('prints counts and a small-sample warning', () => {
    const out = formatReport(summarize(parseLines(fixture)))
    expect(out).toContain('unique visitors: A=2 B=1')
    expect(out).toContain('kiro_click')
    expect(out).toContain('WARNING')
  })
  it('z-test: equal rates give p near 1, a large gap gives a small p', () => {
    expect(zTest(50, 100, 50, 100)).toBeCloseTo(1, 3)
    expect(zTest(30, 100, 50, 100)).toBeLessThan(0.01)
    expect(zTest(0, 0, 1, 1)).toBeNull()
    expect(zTest(0, 10, 0, 10)).toBeNull()
  })
})
