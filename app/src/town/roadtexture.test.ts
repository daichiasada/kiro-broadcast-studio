import { describe, expect, it } from 'vitest'
import { ANTENNAS, BUILDING_BOX, DOORS, HOUSE_BOX, KIRO_HIT, KIRO_SPOT, LAMPS, SIGN_BOX, STREETS, TOWER_BOX, VIEW, VISIT_SPOT, groundLampBox, type Box, type Point } from './layout'
import { PALETTE } from './palette'
import { allDecorationBoxes } from './allBoxes.testkit'
import { CROSSWALKS, SCENERY_LAMPS, lampBox } from './scenery'
import { STREETSIDE_ITEMS } from './streetside'
import { ARROW_SHAPE, JOINT_XS, PAVEMENT, ROAD_ITEMS, ROAD_OPACITY, arrowPoints, crackPath, roadTextureBoxes, tyrePath } from './roadtexture'

const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const inside = (b: Box, o: Box) => b.x >= o.x && b.y >= o.y && b.x + b.w <= o.x + o.w && b.y + b.h <= o.y + o.h
const around = (p: Point, r: number): Box => ({ x: p.x - r, y: p.y - r, w: 2 * r, h: 2 * r })
const street = (id: string) => STREETS.find((s) => s.id === id)!.box
const onStreet = ROAD_ITEMS.filter((p) => p.kind !== 'joint')
const joints = ROAD_ITEMS.filter((p) => p.kind === 'joint')

/** The dashed middle line of every street as boxes (24 on, 20 off, 3 thick), as TownGround draws it. */
function centreDashes(): Box[] {
  return STREETS.flatMap(({ box: b }) => {
    const across = b.w > b.h
    const len = across ? b.w : b.h
    const out: Box[] = []
    for (let s = 0; s < len; s += 44) {
      const l = Math.min(24, len - s)
      out.push(across ? { x: b.x + s, y: b.y + b.h / 2 - 1.5, w: l, h: 3 } : { x: b.x + b.w / 2 - 1.5, y: b.y + s, w: 3, h: l })
    }
    return out
  })
}

describe('road and pavement texture', () => {
  it('has every kind, and an opacity of at most 0.6 for each', () => {
    for (const k of Object.keys(ROAD_OPACITY)) {
      expect(ROAD_ITEMS.some((p) => p.kind === k), k).toBe(true)
      expect(ROAD_OPACITY[k as keyof typeof ROAD_OPACITY], k).toBeLessThanOrEqual(0.6)
    }
  })
  it('stays inside the view', () => {
    for (const { id, box } of roadTextureBoxes()) expect(inside(box, VIEW), id).toBe(true)
  })
  it('puts every street mark inside one street, and main street marks clear of the cross streets', () => {
    for (const p of onStreet) {
      const home = STREETS.filter((s) => inside(p.box, s.box))
      expect(home.length, p.kind).toBeGreaterThan(0)
      if (home.every((s) => s.id === 'main')) for (const s of ['west', 'east']) expect(overlap(p.box, street(s)), `${p.kind}/${s}`).toBe(false)
    }
  })
  it('keeps street marks off the centre dashes, crosswalks, manholes, puddles, kerb ramps and lamps', () => {
    const avoid: [string, Box][] = [
      ...centreDashes().map((b, i): [string, Box] => [`dash${i}`, b]),
      ...CROSSWALKS.map((c, i): [string, Box] => [`crosswalk${i}`, c.box]),
      ...STREETSIDE_ITEMS.map((s, i): [string, Box] => [`${s.kind}${i}`, s.box]),
      ...LAMPS.map((l, i): [string, Box] => [`ground-lamp${i}`, groundLampBox(l)]),
      ...SCENERY_LAMPS.map((l, i): [string, Box] => [`lamp${i}`, lampBox(l)]),
    ]
    for (const { id, box } of roadTextureBoxes()) for (const [n, b] of avoid) if (!id.startsWith('joint')) expect(overlap(box, b), `${id}/${n}`).toBe(false)
  })
  it('keeps street marks off the Kiro spots, visit points and doors', () => {
    const spots: [string, Box][] = [
      ...Object.entries(KIRO_SPOT).map(([k, p]): [string, Box] => [k, around(p, KIRO_HIT / 2)]),
      ...Object.values(VISIT_SPOT).flat().map((p, i): [string, Box] => [`visit${i}`, around(p, KIRO_HIT / 2)]),
      ...Object.entries(DOORS).map(([k, p]): [string, Box] => [`door-${k}`, around(p, KIRO_HIT / 2)]),
    ]
    for (const p of onStreet) for (const [n, b] of spots) expect(overlap(p.box, b), `${p.kind}/${n}`).toBe(false)
  })
  it('puts the pavement joints inside the pavement strip, below the kerb and above the bottom edge', () => {
    for (const p of joints) expect(inside(p.box, PAVEMENT), 'joint').toBe(true)
    expect(joints.length).toBe(JOINT_XS.length + 1)
    for (const s of ['west', 'east', 'main']) for (const p of joints) expect(overlap(p.box, street(s))).toBe(false)
  })
  it('stays off every building, house, antenna, the tower and the sign', () => {
    const solids: [string, Box][] = [
      ...Object.entries(BUILDING_BOX), ...Object.entries(HOUSE_BOX), ['tower', TOWER_BOX], ['sign', SIGN_BOX],
      ...Object.entries(ANTENNAS).map(([k, p]): [string, Box] => [k, around(p, 6)]),
    ]
    for (const { id, box } of roadTextureBoxes()) for (const [n, b] of solids) expect(overlap(box, b), `${id}/${n}`).toBe(false)
  })
  it('does not overlap any other decoration, nor itself', () => {
    const others = allDecorationBoxes(['roadtexture'])
    const all = roadTextureBoxes()
    for (const { id, box } of all) for (const o of others) expect(overlap(box, o.box), `${id}/${o.id}`).toBe(false)
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(overlap(all[i].box, all[j].box), `${all[i].id}/${all[j].id}`).toBe(false)
  })
  it('draws arrows and cracks inside their boxes and keeps every arrow pointing along its box', () => {
    for (const p of ROAD_ITEMS.filter((q) => q.kind === 'arrow')) {
      expect(p.dir, 'dir').toBeDefined()
      expect(p.box.w > p.box.h, `${p.dir}`).toBe(p.dir === 'l' || p.dir === 'r')
      for (const pt of arrowPoints(p.box, p.dir!).split(' ')) {
        const [x, y] = pt.split(',').map(Number)
        expect(x >= p.box.x && x <= p.box.x + p.box.w && y >= p.box.y && y <= p.box.y + p.box.h, pt).toBe(true)
      }
      expect(arrowPoints(p.box, p.dir!).split(' ').length).toBe(ARROW_SHAPE.length)
    }
    for (const p of ROAD_ITEMS.filter((q) => q.kind === 'crack')) {
      for (const pt of crackPath(p.box).match(/[ML][^ML]+/g)!) {
        const [x, y] = pt.slice(1).split(' ').map(Number)
        expect(x >= p.box.x && x <= p.box.x + p.box.w && y >= p.box.y && y <= p.box.y + p.box.h, pt).toBe(true)
      }
    }
    for (const p of ROAD_ITEMS.filter((q) => q.kind === 'tyre')) expect(tyrePath(p.box)).toMatch(/^M/)
  })
  it('uses palette hex colours', () => {
    for (const c of Object.values(PALETTE.roadTexture)) expect(c).toMatch(/^#[0-9a-f]{6}$/i)
  })
})
