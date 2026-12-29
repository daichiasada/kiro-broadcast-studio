import { describe, expect, it } from 'vitest'
import { beaconTone, deriveIndicators, formatClock, onAirState } from './indicators'

const base = { kiros: 15, block: null, programs: 3, cms: 2, beacon: { state: 'clear' as const, text: 'All clear in Tokyo' }, now: new Date(2025, 0, 2, 9, 5).getTime() }

describe('HUD indicators (R3.1)', () => {
  it('derives the six chips from state', () => {
    const c = deriveIndicators(base)
    expect(c.map((i) => i.id)).toEqual(['kiros', 'onair', 'programs', 'cms', 'city', 'clock'])
    expect(c.find((i) => i.id === 'kiros')?.value).toBe('15')
    expect(c.find((i) => i.id === 'programs')?.value).toBe('3')
    expect(c.find((i) => i.id === 'cms')?.value).toBe('2')
    expect(c.find((i) => i.id === 'city')).toMatchObject({ value: 'All clear in Tokyo', tone: 'on' })
    expect(c.find((i) => i.id === 'clock')?.value).toBe('09:05')
  })
  it('gives every chip a sentence for assistive technology', () => {
    for (const i of deriveIndicators(base)) expect(i.aria.length).toBeGreaterThan(i.label.length)
  })
  it('maps the channel block to an on air state', () => {
    expect(onAirState(null)).toEqual({ value: 'Stand by', tone: 'off' })
    expect(onAirState({ type: 'break' })).toEqual({ value: 'CM break', tone: 'on' })
    expect(onAirState({ type: 'news', event: {} as never, scenes: [], startedAt: 0 })).toEqual({ value: 'Breaking news', tone: 'alert' })
  })
  it('maps beacon states to tones', () => {
    expect(['clear', 'elsewhere', 'alert', 'checking', 'offline'].map((s) => beaconTone(s as never))).toEqual(['on', 'warn', 'alert', 'off', 'off'])
  })
  it('formats the clock with two digits', () => {
    expect(formatClock(new Date(2025, 0, 2, 0, 7).getTime())).toBe('00:07')
  })
})
