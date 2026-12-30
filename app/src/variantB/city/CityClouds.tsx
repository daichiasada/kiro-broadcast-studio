import type { ReactNode } from 'react'
import { KIRO } from '../kiro'
import { BEAMS, CLOUD_DECK, CLOUD_PUFFS, corners, iso, type Puff } from './grid'
import { pts } from './draw'

/** Flattening of a puff in the isometric view: a round bump seen from above at the angle of the map. */
const SQUASH = 0.62

const puff = (p: Puff, z: number, fill: string, key: string) => {
  const c = iso(p.gx, p.gy, z)
  return <ellipse key={key} cx={c.x} cy={c.y} rx={p.r} ry={p.r * SQUASH} fill={fill} />
}

/** The shade of the cloud on the ground: the same bumps at ground level, so the deck reads as floating above the district. */
export function CloudShadow() {
  const { rect } = CLOUD_DECK
  return (
    <g data-cloud-shadow aria-hidden="true" opacity={0.4} fill={KIRO.page}>
      <polygon points={pts(corners({ gx: rect.gx + 0.2, gy: rect.gy + 0.1, gw: rect.gw - 0.4, gh: rect.gh - 0.2 }))} />
      {CLOUD_PUFFS.filter((p) => p.layer === 'rim').map((p, i) => puff(p, 0, KIRO.page, `s${i}`))}
    </g>
  )
}

/**
 * The isometric cloud deck over the cloud district (R10.1): a lumpy underside in deep purple, a lit rim in violet, a pale top
 * with a few bumps along the back. The children (the service pods) stand on the top. The deck itself is decoration.
 */
export function CloudDeck({ children }: { children: ReactNode }) {
  const { rect, z, thick } = CLOUD_DECK
  const top = corners(rect, z)
  const low = corners({ gx: rect.gx + 0.15, gy: rect.gy + 0.15, gw: rect.gw - 0.3, gh: rect.gh - 0.3 }, z - thick)
  return (
    <g data-cloud-deck>
      <g aria-hidden="true">
        <polygon points={pts(low)} fill={KIRO.accentDeepest} stroke={KIRO.accentDeepest} strokeWidth={26} strokeLinejoin="round" />
        {CLOUD_PUFFS.filter((p) => p.layer === 'under').map((p, i) => puff(p, z - thick, KIRO.accentDeep, `u${i}`))}
        {CLOUD_PUFFS.filter((p) => p.layer === 'rim').map((p, i) => puff(p, z - thick / 2, KIRO.accentHi, `r${i}`))}
        <polygon points={pts(top)} fill={KIRO.accentHi} stroke={KIRO.accentHi} strokeWidth={22} strokeLinejoin="round" />
        {CLOUD_PUFFS.filter((p) => p.layer === 'rim').map((p, i) => puff({ ...p, r: p.r * 0.8 }, z, KIRO.tint, `t${i}`))}
        <polygon points={pts(top)} fill={KIRO.tint} stroke={KIRO.tint} strokeWidth={14} strokeLinejoin="round" />
        {CLOUD_PUFFS.filter((p) => p.layer === 'top').map((p, i) => puff(p, z + 6, KIRO.text, `b${i}`))}
      </g>
      {children}
    </g>
  )
}

/**
 * Thin dashed cables from the underside of the deck to the right roof corners of the station, agency and production. They are
 * drawn in the scene before the near buildings, so walls, openings, floor badges and Kiros cover them. Decorative, no pointer events.
 */
export function Beams() {
  return (
    <g data-beams aria-hidden="true" pointerEvents="none" fill="none" strokeLinecap="round">
      {BEAMS.map((b) => (
        <g key={b.id} data-beam={b.id}>
          <line x1={b.from.x} y1={b.from.y} x2={b.to.x} y2={b.to.y} stroke={KIRO.page} strokeWidth={5} opacity={0.6} />
          <line className="city-beam" x1={b.from.x} y1={b.from.y} x2={b.to.x} y2={b.to.y} stroke={KIRO.accentHi} strokeWidth={2.5} strokeDasharray="8 7" />
        </g>
      ))}
    </g>
  )
}

/** The landing dots of the beams, on the roof corners, drawn after the buildings so they stay visible. */
export function BeamEnds() {
  return (
    <g data-beam-ends aria-hidden="true" pointerEvents="none">
      {BEAMS.map((b) => <circle key={b.id} data-beam-end={b.id} cx={b.to.x} cy={b.to.y} r={5} fill={KIRO.accentHi} stroke={KIRO.page} strokeWidth={1.5} />)}
    </g>
  )
}
