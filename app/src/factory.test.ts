import { describe, expect, it } from 'vitest'
import { factoryTileOf, parseFactory, sinceText, type FactoryData } from './factory'

const data = (state: FactoryData['state']): FactoryData => ({
  state,
  text: 'fixed text',
  counts: { openPrs: 1, kiroIssues: 2, runningRuns: 3 },
  lastActivityAt: 1000,
  fetchedAt: 2000,
  stale: false,
})

describe('factoryTileOf (R16.25, R17.5)', () => {
  it('maps each server state to a word', () => {
    expect(factoryTileOf('ok', data('working'))).toMatchObject({ state: 'on', sub: 'Working', counts: { openPrs: 1, kiroIssues: 2, runningRuns: 3 } })
    expect(factoryTileOf('ok', data('idle'))).toMatchObject({ state: 'warn', sub: 'Idle' })
    expect(factoryTileOf('ok', data('stopped'))).toMatchObject({ state: 'off', sub: 'Stopped' })
    expect(factoryTileOf('ok', data('error'))).toMatchObject({ state: 'off', sub: 'Unavailable' })
  })
  it('never says Working while checking or offline, even with an old answer', () => {
    expect(factoryTileOf('checking', null).sub).toBe('Checking...')
    expect(factoryTileOf('offline', null).sub).toBe('Unavailable')
    expect(factoryTileOf('offline', data('working')).sub).toBe('Unavailable')
    expect(factoryTileOf('offline', data('working')).state).toBe('off')
    expect(factoryTileOf('ok', null).sub).toBe('Unavailable')
  })
})

describe('parseFactory', () => {
  it('accepts the documented shape and rejects anything else', () => {
    expect(parseFactory(data('idle'))).toEqual(data('idle'))
    expect(parseFactory(null)).toBeNull()
    expect(parseFactory({ state: 'busy', counts: data('idle').counts })).toBeNull()
    expect(parseFactory({ state: 'working' })).toBeNull()
    expect(parseFactory({ state: 'working', counts: { openPrs: -1, kiroIssues: 0, runningRuns: 0 } })).toBeNull()
  })
})

describe('sinceText', () => {
  const now = 10_000_000_000
  it('is relative, and empty without activity', () => {
    expect(sinceText(0, now)).toBe('')
    expect(sinceText(now - 30_000, now)).toBe('just now')
    expect(sinceText(now - 5 * 60_000, now)).toBe('5 min ago')
    expect(sinceText(now - 3 * 3_600_000, now)).toBe('3 hours ago')
    expect(sinceText(now - 5 * 86_400_000, now)).toBe('5 days ago')
  })
})
