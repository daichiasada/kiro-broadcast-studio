import { MAP_FONT } from '../town/layout'
import { PALETTE } from '../town/palette'
import { BED_FLOWERS, CROSSWALKS, CROSSWALK_STRIPES, FLOWER_BEDS, HOMES_SIGN, SCENERY_LAMPS, lampBox } from '../town/scenery'

/** Crosswalks, flower beds, street lamps and a signpost. Decoration only: no state, no events. */
export function TownScenery() {
  const c = PALETTE.scenery
  return (
    <g data-scenery aria-hidden="true">
      {CROSSWALKS.map((w, i) => (
        <g key={i} data-crosswalk={i}>
          {Array.from({ length: CROSSWALK_STRIPES }, (_, n) => {
            const { x, y, w: bw, h } = w.box
            const step = (w.across === 'x' ? h : bw) / CROSSWALK_STRIPES
            return w.across === 'x'
              ? <rect key={n} x={x} y={y + n * step + step * 0.2} width={bw} height={step * 0.6} fill={c.crosswalk} />
              : <rect key={n} x={x + n * step + step * 0.2} y={y} width={step * 0.6} height={h} fill={c.crosswalk} />
          })}
        </g>
      ))}
      {FLOWER_BEDS.map((b, i) => (
        <g key={i} data-flower-bed={i}>
          <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="6" fill={c.bedSoil} stroke={PALETTE.outline} strokeWidth="1" />
          {Array.from({ length: BED_FLOWERS }, (_, n) => {
            const cx = b.x + (b.w / BED_FLOWERS) * (n + 0.5)
            return (
              <g key={n}>
                <circle cx={cx} cy={b.y + b.h / 2 + 2} r="3" fill={c.leaf} />
                <circle cx={cx} cy={b.y + b.h / 2 - 1} r="4" fill={c.flowers[n % c.flowers.length]} />
              </g>
            )
          })}
        </g>
      ))}
      {SCENERY_LAMPS.map((l, i) => {
        const b = lampBox(l)
        return (
          <g key={i} data-scenery-lamp={i}>
            <line x1={l.x} y1={l.y} x2={l.x} y2={b.y + 6} stroke={c.lampPost} strokeWidth="3" />
            <circle cx={l.x} cy={b.y + 6} r="6" fill={c.lampGlow} stroke={PALETTE.outline} strokeWidth="1" />
          </g>
        )
      })}
      <g data-homes-sign>
        <rect x={HOMES_SIGN.box.x} y={HOMES_SIGN.box.y} width={HOMES_SIGN.box.w} height={HOMES_SIGN.box.h} rx="4" fill={c.signBoard} stroke={PALETTE.outline} strokeWidth="2" />
        <text x={HOMES_SIGN.box.x + HOMES_SIGN.box.w / 2} y={HOMES_SIGN.box.y + 19} textAnchor="middle" fontSize={MAP_FONT} fontWeight="700" fill={PALETTE.text}>{HOMES_SIGN.text}</text>
      </g>
    </g>
  )
}
