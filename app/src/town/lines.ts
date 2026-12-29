// Static utility lines in free ground space (decoration only, no behaviour, no timers, no swaying wires).
// Pure data in SVG units of the town view box: three thin utility poles with a crossarm and two insulators on the
// grass strip west of the Homes area, wires that sag gently between neighbouring poles and run along that strip
// (they never cross a road), and a short pipe run with two elbows beside the west wall of the first
// house. All of it is clear of the buildings, houses, labels, streets, tower, On air sign, Kiro hit boxes, the
// existing trees and benches, the other enrichments and each other (lines.test.ts checks it).
import type { Box } from './layout'

/** Left edge, width and height of a pole: the box holds the stem, the crossarm and both insulators. */
export const POLE_X = 849
export const POLE_W = 10
export const POLE_H = 26
/** Top of each pole. */
export const POLE_TOPS = [290, 372, 454]

export const POLES: Box[] = POLE_TOPS.map((y) => ({ x: POLE_X, y, w: POLE_W, h: POLE_H }))

/** The parts of a pole, all inside its box: a stem, a crossarm and an insulator on each end of the arm. */
export function poleParts(p: Box): { stem: Box; arm: Box; insulators: Box[] } {
  return {
    stem: { x: p.x + 3, y: p.y, w: 4, h: p.h },
    arm: { x: p.x, y: p.y + 3, w: p.w, h: 3 },
    insulators: [{ x: p.x, y: p.y, w: 2, h: 3 }, { x: p.x + p.w - 2, y: p.y, w: 2, h: 3 }],
  }
}

/** A wire is a quadratic curve from one crossarm end to the same end of the next pole. */
export interface Wire { x0: number; y0: number; cx: number; cy: number; x1: number; y1: number }

/** How far the control point of a wire lies outside the strip line. The curve itself bends half as far. */
export const SAG_CONTROL = 3
/** Stroke width of a wire. */
export const WIRE_W = 1

/** Two wires (left and right crossarm end) between every pair of neighbouring poles, bowing outward. */
export function wires(): Wire[] {
  return POLES.slice(1).flatMap((b, i) => {
    const a = POLES[i]
    return [-1, 1].map((side) => {
      const x = side < 0 ? a.x + 1 : a.x + a.w - 1
      const y0 = a.y + 4
      const y1 = b.y + 4
      return { x0: x, y0, cx: x + side * SAG_CONTROL, cy: (y0 + y1) / 2, x1: x, y1 }
    })
  })
}

/** SVG path of a wire. */
export const wirePath = (w: Wire): string => `M${w.x0} ${w.y0}Q${w.cx} ${w.cy} ${w.x1} ${w.y1}`

export const WIRE_SAMPLES = 24

/** Points along a wire, from its start to its end. */
export function wirePoints(w: Wire): { x: number; y: number }[] {
  return Array.from({ length: WIRE_SAMPLES + 1 }, (_, i) => {
    const t = i / WIRE_SAMPLES
    const u = 1 - t
    return { x: u * u * w.x0 + 2 * u * t * w.cx + t * t * w.x1, y: u * u * w.y0 + 2 * u * t * w.cy + t * t * w.y1 }
  })
}

/** Box around a wire including its sag and half its stroke width. */
export function wireBox(w: Wire): Box {
  const pts = wirePoints(w)
  const xs = pts.map((p) => p.x)
  const ys = pts.map((p) => p.y)
  const x = Math.min(...xs) - WIRE_W / 2
  const y = Math.min(...ys) - WIRE_W / 2
  return { x, y, w: Math.max(...xs) + WIRE_W / 2 - x, h: Math.max(...ys) + WIRE_W / 2 - y }
}

/** Thickness of the pipe and the size of an elbow joint. */
export const PIPE_W = 3
export const ELBOW = 5

/** Center line of the pipe run: down, a jog to the right, and down again, beside the west wall of the first house. */
export const PIPE_PATH: { x: number; y: number }[] = [{ x: 852, y: 548 }, { x: 852, y: 576 }, { x: 857, y: 576 }, { x: 857, y: 634 }]

/** The straight pieces of the pipe as boxes. */
export function pipeSegments(): Box[] {
  return PIPE_PATH.slice(1).map((p, i) => {
    const q = PIPE_PATH[i]
    return { x: Math.min(p.x, q.x) - PIPE_W / 2, y: Math.min(p.y, q.y) - PIPE_W / 2, w: Math.abs(p.x - q.x) + PIPE_W, h: Math.abs(p.y - q.y) + PIPE_W }
  })
}

/** The two elbow joints, centered on the corners of the pipe path. */
export function pipeElbows(): Box[] {
  return PIPE_PATH.slice(1, -1).map((p) => ({ x: p.x - ELBOW / 2, y: p.y - ELBOW / 2, w: ELBOW, h: ELBOW }))
}

/** Every box of the utility lines, for overlap checks. Wires use their sagging bounds. */
export function lineBoxes(): { id: string; box: Box }[] {
  return [
    ...POLES.map((box, i) => ({ id: `pole${i}`, box })),
    ...wires().map((w, i) => ({ id: `wire${i}`, box: wireBox(w) })),
    ...pipeSegments().map((box, i) => ({ id: `pipe${i}`, box })),
    ...pipeElbows().map((box, i) => ({ id: `elbow${i}`, box })),
  ]
}

// The same shapes as ready-made SVG data, so the render component stays tiny (lines.test.ts checks that they match the boxes above).
export const WIRES_D = 'M850 294Q847 335 850 376M858 294Q861 335 858 376M850 376Q847 417 850 458M858 376Q861 417 858 458'
export const POLES_D = 'M852 290h4v26h-4zM849 293h10v3h-10zM852 372h4v26h-4zM849 375h10v3h-10zM852 454h4v26h-4zM849 457h10v3h-10zM849 290h2v3h-2zM857 290h2v3h-2zM849 372h2v3h-2zM857 372h2v3h-2zM849 454h2v3h-2zM857 454h2v3h-2z'
export const PIPE_POINTS = '852,548 852,576 857,576 857,634'
