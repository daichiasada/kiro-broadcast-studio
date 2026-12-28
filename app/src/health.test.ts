import { describe, expect, it } from 'vitest'
import { DRILL_EVENT, HOME_REGION, NEWS_SCENE_MS, beaconOf, buildBulletin, isHomeAlert, type HealthEvent } from './health'

const ev = (over: Partial<HealthEvent>): HealthEvent => ({ ...DRILL_EVENT, drill: false, id: 'e', ...over })

describe('isHomeAlert', () => {
  it('only counts problems in the home Region', () => {
    expect(isHomeAlert(ev({ regionCode: HOME_REGION }))).toBe(true)
    expect(isHomeAlert(ev({ regionCode: 'me-central-1' }))).toBe(false)
    expect(isHomeAlert(ev({ regionCode: HOME_REGION, level: 'info' }))).toBe(false)
    expect(isHomeAlert(ev({ regionCode: '' }))).toBe(false)
  })
})

describe('beaconOf', () => {
  it('shows each state', () => {
    expect(beaconOf('checking', [], false).state).toBe('checking')
    expect(beaconOf('offline', [], false).state).toBe('offline')
    expect(beaconOf('ok', [], false).state).toBe('clear')
    expect(beaconOf('ok', [ev({ regionCode: 'me-central-1' })], false)).toEqual({ state: 'elsewhere', text: '1 open event elsewhere' })
    expect(beaconOf('ok', [ev({ regionCode: HOME_REGION })], false).state).toBe('alert')
  })
  it('goes to alert during a drill, even when offline', () => {
    expect(beaconOf('offline', [], true).state).toBe('alert')
  })
  it('does not call other Regions an alert', () => {
    expect(beaconOf('ok', [ev({ regionCode: 'us-east-1' }), ev({ regionCode: 'eu-west-1' })], false).text).toBe('2 open events elsewhere')
  })
})

describe('buildBulletin', () => {
  it('has three scenes of about 30 seconds in total', () => {
    const s = buildBulletin(DRILL_EVENT)
    expect(s).toHaveLength(3)
    expect(s.reduce((n, x) => n + x.ms, 0)).toBe(3 * NEWS_SCENE_MS)
  })
  it('marks the drill on every scene', () => {
    for (const s of buildBulletin(DRILL_EVENT)) expect(s.label.startsWith('DRILL')).toBe(true)
  })
  it('does not mark a live event as a drill', () => {
    for (const s of buildBulletin(ev({ drill: false }))) expect(s.label.startsWith('DRILL')).toBe(false)
  })
  it('names no real service in the drill', () => {
    expect(DRILL_EVENT.serviceName).toBe('Example service')
    expect(DRILL_EVENT.drill).toBe(true)
  })
})
