import { PALETTE } from '../town/palette'
import { ARM, HILLS, HORIZON_OPACITY, INSULATOR, INSULATOR_YS, LATTICE_RUNS, LATTICE_W, LAMP_R, MAST_LAMP, SKYLINE, hillPath, insulatorRects, latticePath, skylineRects } from '../town/towersky'
import { TOWER } from '../town/layout'
import { C, L, P, R } from './townShapes'

const c = PALETTE.towerSky

/** Lattice braces, insulators and the static red lamps of the radio tower. Part of the tower group, so it sits under the signal rings. */
export function TowerDetails() {
  const { x, topY } = TOWER
  return (
    <g aria-hidden="true" pointerEvents="none">
      {P(LATTICE_RUNS.map(latticePath).join(''), 'none', c.brace, LATTICE_W)}
      {insulatorRects().map((b, i) => R(b.x, b.y, INSULATOR.w, INSULATOR.h, c.insulator, 0.5, PALETTE.outline, 0.5, `${i}${INSULATOR_YS.length}`))}
      {L(x, topY - 7, x, MAST_LAMP.y, PALETTE.outline, 1.5)}
      {L(x - ARM.half, ARM.y, x + ARM.half, ARM.y, PALETTE.outline, 1.5)}
      {[x - ARM.half, x + ARM.half].map((cx) => C(cx, ARM.y, ARM.lampR, c.lamp, c.lampEdge, 0.6, cx))}
      {C(MAST_LAMP.x, MAST_LAMP.y, LAMP_R, c.lamp, c.lampEdge, 0.6)}
    </g>
  )
}

/** A faint distant hill line and skyline at the horizon above the service tiles. */
export function Horizon() {
  return (
    <g aria-hidden="true" pointerEvents="none" opacity={HORIZON_OPACITY}>
      {HILLS.map((b, i) => P(hillPath(b), c.hills, undefined, undefined, i))}
      {SKYLINE.flatMap(skylineRects).map((b, i) => R(b.x, b.y, b.w, b.h, c.skyline, undefined, undefined, undefined, i))}
    </g>
  )
}
