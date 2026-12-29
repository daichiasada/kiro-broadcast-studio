import { BLANKET, LOTUS, PATH_POINTS, PATH_W, RING_CENTER, RING_R, SIGNPOST, STONES, STUMPS } from '../town/parkextra'
import { PALETTE } from '../town/palette'
import { C, E, L, P, R, RB } from './townShapes'

/** Paving ring and winding footpath. Drawn right after the ground, so they lie under every tree and park item. */
export function TownParkGround() {
  const c = PALETTE.parkExtra
  const { x, y } = RING_CENTER
  return (
    <g aria-hidden="true" pointerEvents="none">
      <path d={`M${PATH_POINTS.map((p) => p.join(' ')).join(' L')}`} fill="none" stroke={c.pathEdge} strokeWidth={PATH_W} strokeLinecap="round" strokeLinejoin="round" />
      <path d={`M${PATH_POINTS.map((p) => p.join(' ')).join(' L')}`} fill="none" stroke={c.path} strokeWidth={PATH_W - 2} strokeLinecap="round" strokeLinejoin="round" />
      {C(x, y, RING_R - 0.75, c.paving, c.pavingEdge, 1.5)}
      {Array.from({ length: 12 }, (_, n) => {
        const a = (n * Math.PI) / 6
        return L(x + Math.cos(a) * 19.5, y + Math.sin(a) * 19.5, x + Math.cos(a) * (RING_R - 1.5), y + Math.sin(a) * (RING_R - 1.5), c.pavingEdge, 1, undefined, n)
      })}
    </g>
  )
}

/** Lotus flowers, picnic blanket, stones, stumps and a blank signpost. Static decoration: no state, no events. */
export function TownParkExtra() {
  const c = PALETTE.parkExtra
  const O = PALETTE.outline
  return (
    <g aria-hidden="true" pointerEvents="none">
      {LOTUS.map((l, i) => (
        <g key={i}>
          {E(l.x + 4, l.y + 5, 4, 3, PALETTE.park.pad, O, 1)}
          {P(`M${l.x + 4} ${l.y + 5} L${l.x + 1.5} ${l.y + 2.5} L${l.x + 4} ${l.y} L${l.x + 6.5} ${l.y + 2.5} Z`, c.lotus, c.lotusEdge, 1)}
        </g>
      ))}
      {RB(BLANKET, c.blanketA, 2, O, 1)}
      {[1, 2, 3].map((n) => L(BLANKET.x + n * 9, BLANKET.y + 1, BLANKET.x + n * 9, BLANKET.y + BLANKET.h - 1, c.blanketB, 4, undefined, n))}
      {[1, 2].map((n) => L(BLANKET.x + 1, BLANKET.y + n * 8, BLANKET.x + BLANKET.w - 1, BLANKET.y + n * 8, c.blanketB, 3, undefined, 10 + n))}
      {STONES.map((s, i) => (
        <g key={i}>
          {E(s.x + s.w * 0.33, s.y + s.h * 0.55, s.w * 0.3, s.h * 0.4, c.stone, c.stoneEdge, 1)}
          {E(s.x + s.w * 0.75, s.y + s.h * 0.65, s.w * 0.2, s.h * 0.3, c.stone, c.stoneEdge, 1)}
        </g>
      ))}
      {STUMPS.map((s, i) => (
        <g key={i}>
          {R(s.x + 0.5, s.y + 4, s.w - 1, s.h - 4.5, c.stump, 1, O, 1)}
          {E(s.x + s.w / 2, s.y + 4, s.w / 2 - 0.5, 3.5, c.stumpTop, O, 1)}
          {E(s.x + s.w / 2, s.y + 4, 1.5, 1, 'none', c.stumpRing, 0.8)}
        </g>
      ))}
      {R(SIGNPOST.x + 6, SIGNPOST.y + 2, 2, SIGNPOST.h - 2, c.post)}
      {R(SIGNPOST.x + 0.5, SIGNPOST.y + 3.5, 11, 5, c.board, 1, O, 1)}
      {R(SIGNPOST.x + 2.5, SIGNPOST.y + 10.5, 11, 5, c.board, 1, O, 1)}
    </g>
  )
}
