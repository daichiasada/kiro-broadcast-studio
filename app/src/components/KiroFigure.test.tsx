import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { KIROS, type KiroState } from '../catalog'
import { HABIT_IDS, PROP_IDS } from '../persona'
import { KiroFigure } from './KiroFigure'
import { GHOST_ANCHORS, GHOST_BODY, GHOST_EYES, GHOST_OUTLINE } from './kiroGhost'
import { PROP_REGISTRY } from './kiroProps'

const STATES: KiroState[] = ['idle', 'move', 'work', 'alert', 'happy']
const markup = (k: (typeof KIROS)[number], extra: Partial<Parameters<typeof KiroFigure>[0]> = {}) =>
  renderToStaticMarkup(<KiroFigure persona={k.persona} state="idle" blinking={false} {...extra} />)

describe('prop registry (R15.2)', () => {
  it('has an entry for each of the 15 props, keyed by its id', () => {
    expect(Object.keys(PROP_REGISTRY).sort()).toEqual([...PROP_IDS].sort())
    for (const id of PROP_IDS) expect(PROP_REGISTRY[id].id).toBe(id)
  })

  it('anchors every prop at a known ghost anchor and draws a data-prop group with a dark outline', () => {
    for (const id of PROP_IDS) {
      const def = PROP_REGISTRY[id]
      expect(Object.keys(GHOST_ANCHORS), id).toContain(def.anchor)
      expect(['back', 'front'], id).toContain(def.layer)
      const svg = renderToStaticMarkup(def.draw('#123456', { dx: 0, dy: 0, rot: 0 }))
      expect(svg, id).toContain(`data-prop="${id}"`)
      expect(svg, id).toContain('aria-hidden="true"')
      expect(svg, id).toContain('#1f2937')
      expect(svg, id).toContain('#123456')
    }
  })
})

describe('KiroFigure (R15.5, R15.3)', () => {
  it('draws every persona prop of every Kiro as data-prop', () => {
    for (const k of KIROS) {
      const svg = markup(k)
      for (const p of k.persona.props) expect(svg, `${k.slug} ${p}`).toContain(`data-prop="${p}"`)
      expect((svg.match(/data-prop=/g) ?? []).length, k.slug).toBe(k.persona.props.length)
    }
  })

  it('keeps the body white and the eyes black whatever the accent, in every state', () => {
    for (const k of KIROS) {
      for (const state of STATES) {
        const svg = markup(k, { state })
        expect(svg, `${k.slug} ${state}`).toContain(`<path d="${GHOST_BODY}" fill="#ffffff"`)
        const bodyTag = svg.match(new RegExp(`<path d="${GHOST_BODY}"[^>]*>`))?.[0] ?? ''
        expect(bodyTag, k.slug).not.toContain(k.persona.accent)
        // The accent appears with the props, and nowhere else: without props the figure has no accent at all.
        expect(svg, k.slug).toContain(k.persona.accent)
        const bare = renderToStaticMarkup(<KiroFigure persona={{ ...k.persona, props: [] }} state={state} />)
        expect(bare, `${k.slug} ${state}`).not.toContain(k.persona.accent)
        if (state === 'happy') expect(svg).toContain('stroke="#000000"')
        else expect(svg).toContain('fill="#000000"')
      }
    }
  })

  it('strokes only the outer contour, so the zero-size eye sub-paths leave no dots', () => {
    expect(GHOST_OUTLINE.startsWith('M')).toBe(true)
    expect(GHOST_OUTLINE.indexOf('M', 1)).toBe(-1)
    expect(GHOST_BODY.startsWith(GHOST_OUTLINE)).toBe(true)
    expect(markup(KIROS[0])).toContain(`<path d="${GHOST_OUTLINE}" fill="none" stroke="#1f2937"`)
  })

  it('draws no mouth and no cheeks', () => {
    const svg = markup(KIROS[0])
    expect(svg).not.toContain('#ff8fb1')
    // Body, shadow and two eyes in neutral state: the only ellipses are the shadow and the eyes.
    const eyeEllipses = (markup(KIROS[0]).match(/<ellipse[^>]*fill="#000000"/g) ?? []).length
    expect(eyeEllipses).toBe(GHOST_EYES.length)
  })

  it('reports the eye shape and the habit in data attributes (R15.6, R15.10)', () => {
    const k = KIROS[0]
    expect(markup(k, { state: 'alert' })).toContain('data-eyes="wide"')
    expect(markup(k, { state: 'work' })).toContain('data-eyes="focused"')
    expect(markup(k, { state: 'happy' })).toContain('data-eyes="happy"')
    expect(markup(k, { blinking: true })).toContain('data-eyes="closed"')
    expect(markup(k)).not.toContain('data-habit')
    expect(markup(k, { habit: k.persona.habit, habitT: 0.5 })).toContain(`data-habit="${k.persona.habit}"`)
  })

  it('moves the figure while a habit plays and returns to the neutral markup at both ends', () => {
    for (const k of KIROS) {
      const neutral = markup(k)
      const habitAt = (t: number) => markup(k, { habit: k.persona.habit, habitT: t }).replace(/ data-habit="[^"]*"/, '')
      expect(habitAt(0), k.slug).toBe(neutral)
      expect(habitAt(1), k.slug).toBe(neutral)
      expect(habitAt(0.25) !== neutral || habitAt(0.5) !== neutral, k.slug).toBe(true)
    }
  })

  it('has a thicker purple outline when selected', () => {
    expect(markup(KIROS[0], { selected: true })).toContain('#4c1d95')
    expect(markup(KIROS[0])).not.toContain('#4c1d95')
  })

  it('every habit id belongs to some Kiro, so each habit pose is drawn once', () => {
    expect(KIROS.map((k) => k.persona.habit).sort()).toEqual([...HABIT_IDS].sort())
  })
})

describe('KiroFigure is pure (R15.8)', () => {
  it('gives the same markup for the same props and uses no CSS class', () => {
    for (const k of KIROS) {
      for (const state of STATES) {
        const a = markup(k, { state, habit: k.persona.habit, habitT: 0.4 })
        const b = markup(k, { state, habit: k.persona.habit, habitT: 0.4 })
        expect(a).toBe(b)
        expect(a, `${k.slug} ${state}`).not.toMatch(/class(Name)?=/)
        expect(a).not.toMatch(/<style|animation/i)
      }
    }
  })
})
