import { describe, expect, it } from 'vitest'
import { GAP_MS, MIN_LEAD_MS, nextAirAt } from './useCmPipeline'

describe('station scheduling rule', () => {
  it('waits at least 10 s after delivery when the line is empty', () => {
    expect(nextAirAt(1000, 0)).toBe(1000 + MIN_LEAD_MS)
  })
  it('never puts a CM on top of the previous one, and leaves a gap', () => {
    const prevEnd = 100_000
    expect(nextAirAt(1000, prevEnd)).toBe(prevEnd + GAP_MS)
  })
  it('keeps first-in-first-out order for back-to-back deliveries', () => {
    const a = nextAirAt(0, 0)
    const aEnd = a + 15_000
    const b = nextAirAt(1000, aEnd)
    expect(b).toBeGreaterThan(aEnd)
  })
})
