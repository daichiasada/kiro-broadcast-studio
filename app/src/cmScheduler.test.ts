import { describe, expect, it } from 'vitest'
import { GAP_MS, MAX_PLAYS, MIN_LEAD_MS, nextAirAt, pickNext, type LibCm } from './cmScheduler'

const cm = (id: number, plays = 0): LibCm => ({ id, seconds: 15, items: [], plays, deliveredAt: id })

describe('nextAirAt', () => {
  it('waits at least 10 s when the line is empty', () => {
    expect(nextAirAt(1000, 0)).toBe(1000 + MIN_LEAD_MS)
  })
  it('never starts on top of the previous CM and leaves a gap', () => {
    expect(nextAirAt(1000, 100_000)).toBe(100_000 + GAP_MS)
  })
})

describe('pickNext', () => {
  it('returns null when the library is empty or every CM is retired', () => {
    expect(pickNext([], null)).toBeNull()
    expect(pickNext([cm(1, MAX_PLAYS)], null)).toBeNull()
  })
  it('lets one CM air several times until it retires', () => {
    const lib = [cm(1)]
    for (let i = 0; i < MAX_PLAYS; i++) {
      const c = pickNext(lib, i === 0 ? null : 1)
      expect(c?.id).toBe(1)
      lib[0] = { ...lib[0], plays: lib[0].plays + 1 }
    }
    expect(pickNext(lib, 1)).toBeNull()
  })
  it('prefers the CM aired least, then the oldest delivery', () => {
    expect(pickNext([cm(1, 2), cm(2, 0), cm(3, 0)], null)?.id).toBe(2)
  })
  it('does not repeat the CM that just aired when another is available', () => {
    expect(pickNext([cm(1, 0), cm(2, 1)], 1)?.id).toBe(2)
    expect(pickNext([cm(1, 0), cm(2, 1)], null)?.id).toBe(1)
  })
  it('repeats the same CM when it is the only one left', () => {
    expect(pickNext([cm(1, 1), cm(2, MAX_PLAYS)], 1)?.id).toBe(1)
  })
})
