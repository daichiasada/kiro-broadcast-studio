import { BANNER, BANNER_POLE, BUNTING, FLAG_POLES, pennantTriangles, poleX, stringY } from '../town/flags'
import { PALETTE } from '../town/palette'

/** Bunting, small flags on poles and a banner pole. Static decoration: no state, no events, no animation. */
export function TownFlags() {
  const c = PALETTE.flags
  return (
    <g data-flags aria-hidden="true" pointerEvents="none">
      {BUNTING.map((b, i) => {
        const bottom = b.box.y + b.box.h
        const steps = 12
        const path = Array.from({ length: steps + 1 }, (_, n) => `${n ? 'L' : 'M'}${b.box.x + (b.box.w * n) / steps} ${stringY(b, n / steps)}`).join(' ')
        return (
          <g key={i}>
            <line x1={b.box.x} y1={b.box.y} x2={b.box.x} y2={bottom} stroke={c.pole} strokeWidth="2" />
            <line x1={b.box.x + b.box.w} y1={b.box.y} x2={b.box.x + b.box.w} y2={bottom} stroke={c.pole} strokeWidth="2" />
            <path d={path} fill="none" stroke={c.string} strokeWidth="1" />
            {pennantTriangles(b).map((tri, n) => (
              <polygon key={n} points={tri.map((p) => `${p.x},${p.y}`).join(' ')} fill={c.pennants[n % c.pennants.length]} stroke={PALETTE.outline} strokeWidth="0.5" />
            ))}
          </g>
        )
      })}
      {FLAG_POLES.map((p, i) => {
        const x = poleX(p)
        return (
          <g key={i}>
            <line x1={x} y1={p.box.y} x2={x} y2={p.box.y + p.box.h} stroke={c.pole} strokeWidth="2" />
            <rect x={x - 1.5} y={p.box.y + p.box.h - 3} width="3" height="3" fill={c.pole} />
            <polygon points={`${x},${p.box.y + 1} ${x + p.flagW},${p.box.y + 1} ${x + p.flagW - 3},${p.box.y + 1 + p.flagH / 2} ${x + p.flagW},${p.box.y + 1 + p.flagH} ${x},${p.box.y + 1 + p.flagH}`} fill={c.flags[i % c.flags.length]} stroke={PALETTE.outline} strokeWidth="0.5" />
          </g>
        )
      })}
      <g>
        <line x1={BANNER_POLE.x + 2} y1={BANNER_POLE.y} x2={BANNER_POLE.x + 2} y2={BANNER_POLE.y + BANNER_POLE.h} stroke={c.pole} strokeWidth="2" />
        <line x1={BANNER_POLE.x + 2} y1={BANNER_POLE.y + 2} x2={BANNER_POLE.x + 2 + BANNER.w + 2} y2={BANNER_POLE.y + 2} stroke={c.pole} strokeWidth="2" />
        <polygon points={`${BANNER_POLE.x + 3},${BANNER_POLE.y + 3} ${BANNER_POLE.x + 3 + BANNER.w},${BANNER_POLE.y + 3} ${BANNER_POLE.x + 3 + BANNER.w},${BANNER_POLE.y + 3 + BANNER.h} ${BANNER_POLE.x + 3 + BANNER.w / 2},${BANNER_POLE.y + 3 + BANNER.h - 5} ${BANNER_POLE.x + 3},${BANNER_POLE.y + 3 + BANNER.h}`} fill={c.banner} stroke={PALETTE.outline} strokeWidth="0.5" />
        <line x1={BANNER_POLE.x + 3} y1={BANNER_POLE.y + 9} x2={BANNER_POLE.x + 3 + BANNER.w} y2={BANNER_POLE.y + 9} stroke={c.bannerTrim} strokeWidth="2" />
        <rect x={BANNER_POLE.x} y={BANNER_POLE.y + BANNER_POLE.h - 3} width="6" height="3" fill={c.pole} />
      </g>
    </g>
  )
}
