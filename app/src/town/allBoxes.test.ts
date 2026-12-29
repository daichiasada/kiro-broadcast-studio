import { describe, expect, it } from 'vitest'
import { DECORATION_SOURCES, allDecorationBoxes } from './allBoxes.testkit'
import { TILE_ROW } from './layout'

const modules = import.meta.glob(['./*.ts', '!./*.test.ts', '!./*.testkit.ts'], { eager: true }) as Record<string, Record<string, unknown>>
// Subsets of a module whose full list is already in the helper.
const SUBSETS = new Set(['parkSolidBoxes', 'parkExtraSolidBoxes', 'parkExtraGroundBoxes'])

describe('allDecorationBoxes', () => {
  it('has a source for every exported *Boxes function of the town modules', () => {
    const known = new Set(Object.values(DECORATION_SOURCES).map((f) => f.name))
    const missing: string[] = []
    for (const [file, exp] of Object.entries(modules)) {
      for (const [name, v] of Object.entries(exp)) {
        if (typeof v === 'function' && /Boxes$/.test(name) && !SUBSETS.has(name) && ![...Object.values(DECORATION_SOURCES)].includes(v as never) && !known.has(name)) missing.push(`${file}:${name}`)
      }
    }
    expect(missing).toEqual([])
  })
  it('returns unique ids and finite boxes', () => {
    const all = allDecorationBoxes()
    expect(all.length).toBeGreaterThan(60)
    expect(new Set(all.map((b) => b.id)).size).toBe(all.length)
    for (const { id, box } of all) for (const n of [box.x, box.y, box.w, box.h]) expect(Number.isFinite(n), id).toBe(true)
  })
  it('leaves out the named sources', () => {
    expect(allDecorationBoxes(['roofs']).some((b) => b.id.startsWith('roofs:'))).toBe(false)
    expect(allDecorationBoxes().some((b) => b.id.startsWith('roofs:'))).toBe(true)
  })
  it('keeps every decoration box off the service tile row', () => {
    const t = TILE_ROW
    for (const { id, box } of allDecorationBoxes()) expect(box.x < t.x + t.w && t.x < box.x + box.w && box.y < t.y + t.h && t.y < box.y + box.h, id).toBe(false)
  })
})
