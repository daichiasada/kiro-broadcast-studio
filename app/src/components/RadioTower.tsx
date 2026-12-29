import { useEffect, useRef, useState } from 'react'
import { ANTENNAS, TOWER, TOWER_HALF_W, type Point } from '../town/layout'
import { PALETTE } from '../town/palette'
import { FLICKER_MS, RING_BURST_MS, RING_CYCLE_MS, signalLabel, type Signal } from '../town/signal'

const RING_RADII = [34, 56, 78]
/** Half the width of one ring arc, in radians. */
const ARC_HALF = 0.22
const CYCLES = Math.max(1, Math.floor(RING_BURST_MS / RING_CYCLE_MS))

const arcPath = (from: Point, to: Point, r: number) => {
  const a = Math.atan2(to.y - from.y, to.x - from.x)
  const p = (t: number) => `${(from.x + r * Math.cos(t)).toFixed(1)} ${(from.y + r * Math.sin(t)).toFixed(1)}`
  return `M ${p(a - ARC_HALF)} A ${r} ${r} 0 0 1 ${p(a + ARC_HALF)}`
}

/** True for `FLICKER_MS` after the signal turns `news` (R16.4). Never at any other time. */
function useFlicker(signal: Signal) {
  const prev = useRef<Signal>('off')
  const [flicker, setFlicker] = useState(false)
  useEffect(() => {
    const started = signal === 'news' && prev.current !== 'news'
    prev.current = signal
    if (!started) return
    setFlicker(true)
    const t = setTimeout(() => setFlicker(false), FLICKER_MS)
    return () => clearTimeout(t)
  }, [signal])
  return flicker && signal === 'news'
}

/**
 * The radio tower on the station roof (R16.3 to R16.5).
 * Rings are drawn from the tower toward the three antennas while the signal is `on` or `news`. A change of signal remounts them (by key), which restarts the CSS animation: two cycles (5 s), then static rings.
 */
export function RadioTower({ signal }: { signal: Signal }) {
  const { x, baseY, topY } = TOWER
  const tip: Point = { x, y: topY }
  const flicker = useFlicker(signal)
  return (
    <g data-tower data-signal={signal} data-flicker={flicker ? 'true' : undefined} role="img" aria-label={signalLabel(signal)}>
      <polygon points={`${x - TOWER_HALF_W},${baseY} ${x + TOWER_HALF_W},${baseY} ${x},${topY}`} fill={PALETTE.towerBody} stroke={PALETTE.outline} strokeWidth="2" />
      <line x1={x - 8} y1={baseY - 70} x2={x + 8} y2={baseY - 70} stroke={PALETTE.outline} strokeWidth="2" />
      <line x1={x - 5} y1={baseY - 140} x2={x + 5} y2={baseY - 140} stroke={PALETTE.outline} strokeWidth="2" />
      <circle cx={x} cy={topY} r="7" fill={PALETTE.signal[signal]} stroke={PALETTE.outline} strokeWidth="2" />
      {signal !== 'off' && (
        <g key={signal} data-rings className={flicker ? 'ring-flicker' : undefined} style={{ animationDuration: `${FLICKER_MS}ms` }} fill="none" stroke={PALETTE.signal[signal]} strokeWidth="3" strokeLinecap="round">
          {Object.entries(ANTENNAS).flatMap(([id, to]) =>
            RING_RADII.map((r) => (
              <path
                key={`${id}-${r}`}
                data-ring={id}
                className="ring"
                d={arcPath(tip, to, r)}
                style={{ transformOrigin: `${x}px ${topY}px`, animationDuration: `${RING_CYCLE_MS}ms`, animationIterationCount: CYCLES }}
              />
            )),
          )}
        </g>
      )}
    </g>
  )
}
