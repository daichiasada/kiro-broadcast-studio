import { describe, expect, it } from 'vitest'
import { KIROS } from './catalog'
import { HABIT_IDS, PROP_IDS, personaLine } from './persona'

const HYPE = [
  'revolutionary', 'game-changer', 'game-changing', 'seamless', 'effortless', 'blazing fast',
  'magic', 'best-ever', 'unleash', 'supercharge',
]

describe('persona data (R15.1)', () => {
  it('gives every Kiro a persona with 1-2 known props and a known habit', () => {
    for (const k of KIROS) {
      expect(k.persona, k.slug).toBeDefined()
      expect(k.persona.props.length, k.slug).toBeGreaterThanOrEqual(1)
      expect(k.persona.props.length, k.slug).toBeLessThanOrEqual(2)
      expect(new Set(k.persona.props).size, k.slug).toBe(k.persona.props.length)
      for (const p of k.persona.props) expect(PROP_IDS, `${k.slug} ${p}`).toContain(p)
      expect(HABIT_IDS, k.slug).toContain(k.persona.habit)
    }
  })

  it('uses each of the 15 props at most once across the world', () => {
    expect(PROP_IDS.length).toBe(15)
    const used = KIROS.flatMap((k) => k.persona.props)
    expect(new Set(used).size).toBe(used.length)
  })

  it('gives every Kiro its own habit, and every habit is used', () => {
    const habits = KIROS.map((k) => k.persona.habit)
    expect(new Set(habits).size).toBe(habits.length)
    for (const h of HABIT_IDS) expect(habits).toContain(h)
  })
})

describe('accent colours (R15.3)', () => {
  it('are #rrggbb and unique per Kiro', () => {
    const accents = KIROS.map((k) => k.persona.accent)
    for (const a of accents) expect(a).toMatch(/^#[0-9a-f]{6}$/)
    expect(new Set(accents).size).toBe(accents.length)
  })
})

describe('small-talk lines (R15.4)', () => {
  it('has at least three lines per Kiro', () => {
    for (const k of KIROS) expect(k.persona.smallTalk.length, k.slug).toBeGreaterThanOrEqual(3)
  })

  it('are 12 words or fewer, printable ASCII, no digits, no links, no hype', () => {
    for (const k of KIROS) {
      for (const line of k.persona.smallTalk) {
        const where = `${k.slug}: ${line}`
        expect(line.trim().split(/\s+/).length, where).toBeLessThanOrEqual(12)
        expect(line, where).toMatch(/^[\x20-\x7e]+$/)
        expect(line, where).not.toMatch(/\d/)
        expect(line.toLowerCase(), where).not.toMatch(/http|www\.|\.com/)
        for (const h of HYPE) expect(line.toLowerCase(), where).not.toContain(h)
      }
    }
  })

  it('does not repeat a line inside one Kiro', () => {
    for (const k of KIROS) expect(new Set(k.persona.smallTalk).size, k.slug).toBe(k.persona.smallTalk.length)
  })
})

describe('personaLine (R15.18)', () => {
  it('gives a sentence pair for every Kiro: props, then the habit', () => {
    for (const k of KIROS) {
      const line = personaLine(k)
      expect(line, k.slug).toMatch(/^[A-Z][^.]*\. Now and then: [^.]+\.$/)
    }
  })

  it('reads like the requirement example for Master Control Kiro', () => {
    const k = KIROS.find((x) => x.slug === 'master_control')!
    expect(personaLine(k)).toBe('Wears a headset. Now and then: adjusts the headset.')
  })

  it('joins two props with "and"', () => {
    const k = KIROS.find((x) => x.slug === 'producer')!
    expect(personaLine(k)).toBe('Holds a clipboard and wears glasses. Now and then: looks down at the clipboard.')
  })
})
