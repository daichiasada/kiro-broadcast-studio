import { MAP_FONT } from '../town/layout'
import { PALETTE } from '../town/palette'
import { STROKE } from '../town/style'
import { C, L, R, RB } from './townShapes'
import { CROSSWALKS, CROSSWALK_STRIPES, HOMES_SIGN, SCENERY_LAMPS, lampBox } from '../town/scenery'

/** Crosswalks, street lamps and a signpost. Decoration only: no state, no events. */
export function TownScenery() {
  const c = PALETTE.scenery
  return (
    <g aria-hidden="true">
      {CROSSWALKS.map((w, i) => (
        <g key={i}>
          {Array.from({ length: CROSSWALK_STRIPES }, (_, n) => {
            const { x, y, w: bw, h } = w.box
            const step = (w.across === 'x' ? h : bw) / CROSSWALK_STRIPES
            return w.across === 'x'
              ? R(x, y + n * step + step * 0.2, bw, step * 0.6, c.crosswalk, undefined, undefined, undefined, n)
              : R(x + n * step + step * 0.2, y, step * 0.6, h, c.crosswalk, undefined, undefined, undefined, n)
          })}
        </g>
      ))}
      {SCENERY_LAMPS.map((l, i) => {
        const b = lampBox(l)
        return (
          <g key={i}>
            {L(l.x, l.y, l.x, b.y + 6, c.lampPost, STROKE)}
            {C(l.x, b.y + 6, 6, c.lampGlow, PALETTE.outline, STROKE)}
          </g>
        )
      })}
      <g>
        {RB(HOMES_SIGN.box, c.signBoard, 4, PALETTE.outline, STROKE)}
        <text x={HOMES_SIGN.box.x + HOMES_SIGN.box.w / 2} y={HOMES_SIGN.box.y + 19} textAnchor="middle" fontSize={MAP_FONT} fontWeight="700" fill={PALETTE.text}>{HOMES_SIGN.text}</text>
      </g>
    </g>
  )
}
