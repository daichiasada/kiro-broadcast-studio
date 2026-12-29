import { BOARD_NOTES, CLOCK_HANDS, POSTER_BARS, POSTER_BAR_W, WALL_ITEMS, center, clockRadius, handEnd, posterStar, type WallItem } from '../town/posters'
import { PALETTE } from '../town/palette'

/** Posters, notice boards and wall clocks. Static decoration: no text, fixed clock hands, no state, no events, no animation. */
export function TownPosters() {
  const c = PALETTE.posters
  const draw = (w: WallItem) => {
    const { x, y, w: bw, h: bh } = w.box
    if (w.kind === 'poster') {
      return (
        <g>
          <rect x={x} y={y} width={bw} height={bh} fill={c.papers[(w.tone ?? 0) % c.papers.length]} stroke={PALETTE.outline} strokeWidth="1" />
          {w.design === 'stars' ? (
            <>
              <polygon points={posterStar(w.box).map((p) => `${p.x},${p.y}`).join(' ')} fill={c.star} />
              <rect x={x + bw * 0.2} y={y + bh * 0.76} width={bw * 0.6} height="2" fill={c.bar} />
            </>
          ) : (
            POSTER_BARS.map(([fx, fh], i) => (
              <rect key={i} x={x + bw * fx} y={y + bh - 3 - (bh - 8) * fh} width={bw * POSTER_BAR_W} height={(bh - 8) * fh} fill={c.bar} />
            ))
          )}
        </g>
      )
    }
    if (w.kind === 'board') {
      return (
        <g>
          <rect x={x} y={y} width={bw} height={bh} fill={c.cork} stroke={c.corkEdge} strokeWidth="2" />
          {BOARD_NOTES.map(([fx, fy, fw, fh], i) => (
            <g key={i}>
              <rect x={x + bw * fx} y={y + bh * fy} width={bw * fw} height={bh * fh} fill={c.notes[i % c.notes.length]} stroke={PALETTE.outline} strokeWidth="0.5" />
              <circle cx={x + bw * (fx + fw / 2)} cy={y + bh * fy + 1.5} r="1" fill={c.pin} />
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
      <g>
        <circle cx={m.x} cy={m.y} r={r - 1} fill={c.clockFace} stroke={c.clockRim} strokeWidth="2" />
        <line x1={m.x} y1={m.y} x2={hour.x} y2={hour.y} stroke={c.hand} strokeWidth="1.5" strokeLinecap="round" />
        <line x1={m.x} y1={m.y} x2={minute.x} y2={minute.y} stroke={c.hand} strokeWidth="1" strokeLinecap="round" />
        <circle cx={m.x} cy={m.y} r="1" fill={c.hand} />
      </g>
    )
  }
  return (
    <g data-posters aria-hidden="true" pointerEvents="none">
      {WALL_ITEMS.map((w, i) => <g key={i}>{draw(w)}</g>)}
    </g>
  )
}
