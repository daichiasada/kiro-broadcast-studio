import { BOARD_NOTES, CLOCK_HANDS, POSTER_BARS, POSTER_BAR_W, WALL_ITEMS, center, clockRadius, handEnd, posterStar, type WallItem } from '../town/posters'
import { PALETTE } from '../town/palette'
import { C, G, L, R } from './townShapes'

/** Posters, notice boards and wall clocks. Static decoration: no text, fixed clock hands, no state, no events, no animation. */
export function TownPosters() {
  const c = PALETTE.posters
  const draw = (w: WallItem, k: number) => {
    const { x, y, w: bw, h: bh } = w.box
    if (w.kind === 'poster') {
      return (
        <g key={k}>
          {R(x, y, bw, bh, c.papers[(w.tone ?? 0) % c.papers.length], undefined, PALETTE.outline, 1)}
          {w.design === 'stars' ? (
            <>
              {G(posterStar(w.box).map((p) => `${p.x},${p.y}`).join(' '), c.star)}
              {R(x + bw * 0.2, y + bh * 0.76, bw * 0.6, 2, c.bar)}
            </>
          ) : (
            POSTER_BARS.map(([fx, fh], i) => R(x + bw * fx, y + bh - 3 - (bh - 8) * fh, bw * POSTER_BAR_W, (bh - 8) * fh, c.bar, undefined, undefined, undefined, i))
          )}
        </g>
      )
    }
    if (w.kind === 'board') {
      return (
        <g key={k}>
          {R(x, y, bw, bh, c.cork, undefined, c.corkEdge, 2)}
          {BOARD_NOTES.map(([fx, fy, fw, fh], i) => (
            <g key={i}>
              {R(x + bw * fx, y + bh * fy, bw * fw, bh * fh, c.notes[i % c.notes.length], undefined, PALETTE.outline, 0.5)}
              {C(x + bw * (fx + fw / 2), y + bh * fy + 1.5, 1, c.pin)}
            </g>
          ))}
        </g>
      )
    }
    const m = center(w.box)
    const r = clockRadius(w.box)
    const hour = handEnd(w.box, CLOCK_HANDS.hour)
    const minute = handEnd(w.box, CLOCK_HANDS.minute)
    return (
      <g key={k}>
        {C(m.x, m.y, r - 1, c.clockFace, c.clockRim, 2)}
        {L(m.x, m.y, hour.x, hour.y, c.hand, 1.5, 'round')}
        {L(m.x, m.y, minute.x, minute.y, c.hand, 1, 'round')}
        {C(m.x, m.y, 1, c.hand)}
      </g>
    )
  }
  return (
    <g aria-hidden="true" pointerEvents="none">
      {WALL_ITEMS.map(draw)}
    </g>
  )
}
