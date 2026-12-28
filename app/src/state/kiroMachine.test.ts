import { describe, expect, it } from 'vitest'
import { initialStation, isKiroState, stationReducer } from './kiroMachine'

describe('stationReducer', () => {
  it('starts every Kiro idle in its home room', () => {
    const s = initialStation()
    expect(s.ops).toEqual({ room: 'infra', state: 'idle' })
    expect(s.producer.room).toBe('programming')
  })
  it('patches one Kiro and leaves others alone', () => {
    const s = stationReducer(initialStation(), { type: 'set', slug: 'ops', patch: { state: 'alert' } })
    expect(s.ops.state).toBe('alert')
    expect(s.gateway.state).toBe('idle')
  })
  it('ignores unknown slugs', () => {
    const s = initialStation()
    expect(stationReducer(s, { type: 'set', slug: 'nope', patch: { state: 'work' } })).toBe(s)
  })
  it('fills in missing Kiros on load', () => {
    const s = stationReducer(initialStation(), { type: 'load', kiros: { ops: { room: 'gateway', state: 'work' } } })
    expect(s.ops.room).toBe('gateway')
    expect(s.engineer.state).toBe('idle')
  })
  it('setIf only changes a Kiro that is still in the expected state', () => {
    const alerting = stationReducer(initialStation(), { type: 'set', slug: 'gateway', patch: { state: 'alert' } })
    expect(stationReducer(alerting, { type: 'setIf', slug: 'gateway', from: 'work', patch: { state: 'idle' } }).gateway.state).toBe('alert')
    expect(stationReducer(alerting, { type: 'setIf', slug: 'gateway', from: 'alert', patch: { state: 'idle' } }).gateway.state).toBe('idle')
  })
  it('validates states', () => {
    expect(isKiroState('work')).toBe(true)
    expect(isKiroState('dance')).toBe(false)
  })
})
