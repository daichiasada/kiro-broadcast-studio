import { MAP_FONT } from '../town/layout'
import { PALETTE } from '../town/palette'
import { C, L, R } from './townShapes'
import { BED_FLOWERS, CROSSWALKS, CROSSWALK_STRIPES, FLOWER_BEDS, HOMES_SIGN, SCENERY_LAMPS, lampBox } from '../town/scenery'

/** Crosswalks, flower beds, street lamps and a signpost. Decoration only: no state, no events. */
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
      {FLOWER_BEDS.map((b, i) => (
        <g key={i}>
          {R(b.x, b.y, b.w, b.h, c.bedSoil, 6, PALETTE.outline, 1)}
          {Array.from({ length: BED_FLOWERS }, (_, n) => {
            const cx = b.x + (b.w / BED_FLOWERS) * (n + 0.5)
            return (
              <g key={n}>
                {C(cx, b.y + b.h / 2 + 2, 3, c.leaf)}
                {C(cx, b.y + b.h / 2 - 1, 4, c.flowers[n % c.flowers.length])}
              </g>
            )
          })}
        </g>
      ))}
      {SCENERY_LAMPS.map((l, i) => {
        const b = lampBox(l)
        return (
          <g key={i}>
            {L(l.x, l.y, l.x, b.y + 6, c.lampPost, 3)}
            {C(l.x, b.y + 6, 6, c.lampGlow, PALETTE.outline, 1)}
          </g>
        )
      })}
      <g>
        {R(HOMES_SIGN.box.x, HOMES_SIGN.box.y, HOMES_SIGN.box.w, HOMES_SIGN.box.h, c.signBoard, 4, PALETTE.outline, 2)}
        <text x={HOMES_SIGN.box.x + HOMES_SIGN.box.w / 2} y={HOMES_SIGN.box.y + 19} textAnchor="middle" fontSize={MAP_FONT} fontWeight="700" fill={PALETTE.text}>{HOMES_SIGN.text}</text>
      </g>
    </g>
  )
}
