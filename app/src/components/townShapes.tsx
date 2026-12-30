import type { Key } from 'react'
import type { Box } from '../town/layout'

// Positional shape helpers for the static town art. They keep the bundle small (R16.29): one short call per shape
// instead of a full JSX element. Pass undefined to skip an attribute; React leaves undefined attributes out of the DOM.
type N = number | string | undefined
type S = string | undefined

export const R = (x: N, y: N, width: N, height: N, fill?: S, rx?: N, stroke?: S, strokeWidth?: N, key?: Key) => (
  <rect key={key} x={x} y={y} width={width} height={height} fill={fill} rx={rx} stroke={stroke} strokeWidth={strokeWidth} />
)

/** R for a whole box. */
export const RB = (b: Box, fill?: S, rx?: N, stroke?: S, strokeWidth?: N, key?: Key) => R(b.x, b.y, b.w, b.h, fill, rx, stroke, strokeWidth, key)

export const C = (cx: N, cy: N, r: N, fill?: S, stroke?: S, strokeWidth?: N, key?: Key) => (
  <circle key={key} cx={cx} cy={cy} r={r} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
)

export const E = (cx: N, cy: N, rx: N, ry: N, fill?: S, stroke?: S, strokeWidth?: N, key?: Key) => (
  <ellipse key={key} cx={cx} cy={cy} rx={rx} ry={ry} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
)

export const L = (x1: N, y1: N, x2: N, y2: N, stroke?: S, strokeWidth?: N, strokeLinecap?: 'round', key?: Key) => (
  <line key={key} x1={x1} y1={y1} x2={x2} y2={y2} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap={strokeLinecap} />
)

export const P = (d: string, fill?: S, stroke?: S, strokeWidth?: N, key?: Key) => <path key={key} d={d} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />

export const G = (points: string, fill?: S, stroke?: S, strokeWidth?: N, key?: Key) => (
  <polygon key={key} points={points} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
)
