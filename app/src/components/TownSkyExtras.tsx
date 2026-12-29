import { SKY_CLOUDS } from '../town/roofs'
import { BALLOON, BALLOON_BASKET, BALLOON_STRINGS, CONTRAIL, FLOCK, FLOCK_STROKE, cloudShade } from '../town/skyextras'
import { PALETTE } from '../town/palette'
import { Horizon } from './TowerDetails'
import { E, L, P, RB } from './townShapes'

/** Cloud shading, a faint contrail, a distant flock and a still balloon. Static: no state, no events, no animation. */
export function TownSkyExtras() {
  const c = PALETTE.skyExtras
  return (
    <g aria-hidden="true" pointerEvents="none">
      <Horizon />
      <g fill={c.shade}>
        {SKY_CLOUDS.map((k, i) => { const s = cloudShade(k); return E(s.cx, s.cy, s.rx, s.ry, undefined, undefined, undefined, i) })}
      </g>
      <line x1={CONTRAIL.x0} y1={CONTRAIL.y0} x2={CONTRAIL.x1} y2={CONTRAIL.y1} stroke={c.trail} strokeWidth={CONTRAIL.w} strokeLinecap="round" opacity="0.7" />
      {FLOCK.map((b, i) => P(`M${b.x} ${b.y + b.h} q${b.w / 4} ${-b.h * 2} ${b.w / 2} 0 q${b.w / 4} ${-b.h * 2} ${b.w / 2} 0`, 'none', PALETTE.outline, FLOCK_STROKE, i))}
      {BALLOON_STRINGS.map(([x1, y1, x2, y2], i) => L(x1, y1, x2, y2, c.string, 1, undefined, i))}
      {RB(BALLOON_BASKET, c.basket, 1, PALETTE.outline, 1)}
      {E(BALLOON.cx, BALLOON.cy, BALLOON.rx, BALLOON.ry, c.balloon, PALETTE.outline, BALLOON.stroke)}
      <path d={`M${BALLOON.cx - 6} ${BALLOON.cy - 1} Q${BALLOON.cx} ${BALLOON.cy + 4} ${BALLOON.cx + 6} ${BALLOON.cy - 1}`} fill="none" stroke={c.balloonBand} strokeWidth="3" />
    </g>
  )
}
