import { describe, expect, it } from 'vitest'
import type { Block } from '../useChannel'
import { FLICKER_MS, RING_BURST_MS, RING_CYCLE_MS, signalLabel, signalOf } from './signal'

const program: Block = {
  type: 'program',
  program: { id: 'p1', title: 'T', kind: 'article', seconds: 60 } as never,
  startedAt: 0,
  endsAt: 60000,
}
const news = { type: 'news', event: {}, scenes: [], startedAt: 0 } as unknown as Block

describe('signalOf', () => {
  it('is off for no block, stand-by and resuming', () => {
    expect(signalOf(null)).toBe('off')
    expect(signalOf(undefined, true)).toBe('off')
    expect(signalOf({ type: 'standby' })).toBe('off')
    expect(signalOf({ type: 'standby', resuming: true }, true)).toBe('off')
  })
  it('is on for a program and a CM break', () => {
    expect(signalOf(program)).toBe('on')
    expect(signalOf({ type: 'break' }, false)).toBe('on')
    expect(signalOf({ type: 'break' }, true)).toBe('on')
  })
  it('is news for the news block', () => {
    expect(signalOf(news)).toBe('news')
  })
})

describe('signalLabel', () => {
  it('names all three states', () => {
    expect(signalLabel('on')).toBe('Radio tower, on air')
    expect(signalLabel('news')).toBe('Radio tower, breaking news')
    expect(signalLabel('off')).toBe('Radio tower, off air')
  })
})

describe('timing constants', () => {
  it('keep the flicker slow and the ring burst short', () => {
    expect(FLICKER_MS).toBeGreaterThanOrEqual(1000)
    expect(RING_CYCLE_MS).toBeGreaterThanOrEqual(2000)
    expect(RING_BURST_MS).toBeLessThanOrEqual(5000)
  })
})
