import { BANNER, BANNER_POLE, BUNTING, FLAG_POLES, pennantTriangles, poleX, stringY } from '../town/flags'
import { PALETTE } from '../town/palette'
import { G, L, P, R } from './townShapes'

/** Bunting, small flags on poles and a banner pole. Static decoration: no state, no events, no animation. */
export function TownFlags() {
  const c = PALETTE.flags
  return (
    <g aria-hidden="true" pointerEvents="none">
      {BUNTING.map((b, i) => {
        const bottom = b.box.y + b.box.h
        const steps = 12
        const path = Array.from({ length: steps + 1 }, (_, n) => `${n ? 'L' : 'M'}${b.box.x + (b.box.w * n) / steps} ${stringY(b, n / steps)}`).join(' ')
        return (
          <g key={i}>
            {L(b.box.x, b.box.y, b.box.x, bottom, c.pole, 2)}
            {L(b.box.x + b.box.w, b.box.y, b.box.x + b.box.w, bottom, c.pole, 2)}
            {P(path, 'none', c.string, 1)}
            {pennantTriangles(b).map((tri, n) => G(tri.map((p) => `${p.x},${p.y}`).join(' '), c.pennants[n % c.pennants.length], PALETTE.outline, 0.5, n))}
          </g>
        )
      })}
      {FLAG_POLES.map((p, i) => {
        const x = poleX(p)
        return (
          <g key={i}>
            {L(x, p.box.y, x, p.box.y + p.box.h, c.pole, 2)}
            {R(x - 1.5, p.box.y + p.box.h - 3, 3, 3, c.pole)}
            {G(`${x},${p.box.y + 1} ${x + p.flagW},${p.box.y + 1} ${x + p.flagW - 3},${p.box.y + 1 + p.flagH / 2} ${x + p.flagW},${p.box.y + 1 + p.flagH} ${x},${p.box.y + 1 + p.flagH}`, c.flags[i % c.flags.length], PALETTE.outline, 0.5)}
          </g>
        )
      })}
      <g>
        {L(BANNER_POLE.x + 2, BANNER_POLE.y, BANNER_POLE.x + 2, BANNER_POLE.y + BANNER_POLE.h, c.pole, 2)}
        {L(BANNER_POLE.x + 2, BANNER_POLE.y + 2, BANNER_POLE.x + 2 + BANNER.w + 2, BANNER_POLE.y + 2, c.pole, 2)}
        {G(`${BANNER_POLE.x + 3},${BANNER_POLE.y + 3} ${BANNER_POLE.x + 3 + BANNER.w},${BANNER_POLE.y + 3} ${BANNER_POLE.x + 3 + BANNER.w},${BANNER_POLE.y + 3 + BANNER.h} ${BANNER_POLE.x + 3 + BANNER.w / 2},${BANNER_POLE.y + 3 + BANNER.h - 5} ${BANNER_POLE.x + 3},${BANNER_POLE.y + 3 + BANNER.h}`, c.banner, PALETTE.outline, 0.5)}
        {L(BANNER_POLE.x + 3, BANNER_POLE.y + 9, BANNER_POLE.x + 3 + BANNER.w, BANNER_POLE.y + 9, c.bannerTrim, 2)}
        {R(BANNER_POLE.x, BANNER_POLE.y + BANNER_POLE.h - 3, 6, 3, c.pole)}
      </g>
    </g>
  )
}
