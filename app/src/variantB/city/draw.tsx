import { CITY } from '../kiro'
import { KIRO } from '../kiro'
import { ORIGIN, corners, iso, type Pt, type Rect, type Volume } from './grid'

export const pts = (a: Pt[]) => a.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
export const rel = (p: Pt): Pt => ({ x: p.x - ORIGIN.x, y: p.y - ORIGIN.y })
export const at = (gx: number, gy: number) => rel(iso(gx, gy))

/** Faces of an extruded block: roof, right wall (+gx) and left wall (+gy), as point lists. */
export function faces(r: Rect, z: number, h: number): { top: Pt[]; right: Pt[]; left: Pt[] } {
  const { gx, gy, gw, gh } = r
  return {
    top: corners(r, z + h),
    right: [iso(gx + gw, gy, z + h), iso(gx + gw, gy + gh, z + h), iso(gx + gw, gy + gh, z), iso(gx + gw, gy, z)],
    left: [iso(gx, gy + gh, z + h), iso(gx + gw, gy + gh, z + h), iso(gx + gw, gy + gh, z), iso(gx, gy + gh, z)],
  }
}

/** The outline of a block as seen: the hexagon around its three visible faces. */
export function silhouette(r: Rect, h: number, z = 0): Pt[] {
  const { gx, gy, gw, gh } = r
  return [iso(gx, gy + gh, z + h), iso(gx, gy, z + h), iso(gx + gw, gy, z + h), iso(gx + gw, gy, z), iso(gx + gw, gy + gh, z), iso(gx, gy + gh, z)]
}

/** A flat rectangle on the front face (+gy side) of a block, from tile x `gx0` to `gx1` at the face line `gy`, between heights z0 and z1. */
export const frontPlate = (gx0: number, gx1: number, gy: number, z0: number, z1: number): Pt[] => [iso(gx0, gy, z1), iso(gx1, gy, z1), iso(gx1, gy, z0), iso(gx0, gy, z0)]
/** The same on the right face (+gx side), between tile y values. */
export const sidePlate = (gx: number, gy0: number, gy1: number, z0: number, z1: number): Pt[] => [iso(gx, gy0, z1), iso(gx, gy1, z1), iso(gx, gy1, z0), iso(gx, gy0, z0)]

/** Text laid on a front face reads left to right and runs down to the right with the +gx axis. */
export const frontText = (p: Pt) => `matrix(1 0.5 0 1 ${p.x.toFixed(1)} ${p.y.toFixed(1)})`

export function Block({ v }: { v: Volume }) {
  const t = CITY.zone[v.zone]
  const f = faces(v.rect, v.z ?? 0, v.h)
  return (
    <g data-block={v.id} stroke={CITY.slabSide} strokeWidth={1} strokeLinejoin="round">
      <polygon points={pts(f.left)} fill={t.left} />
      <polygon points={pts(f.right)} fill={t.right} />
      {v.h >= 40 && <polygon points={pts(f.left)} fill="url(#city-win-l)" stroke="none" />}
      {v.h >= 40 && <polygon points={pts(f.right)} fill="url(#city-win-r)" stroke="none" />}
      <polygon points={pts(f.top)} fill={t.top} />
    </g>
  )
}

/** The halo that keeps map text readable on any ground. */
export const HALO = { stroke: KIRO.page, strokeWidth: 5, strokeLinejoin: 'round', paintOrder: 'stroke' } as const
