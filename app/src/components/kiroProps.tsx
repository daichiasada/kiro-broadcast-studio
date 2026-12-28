// Props for the Kiro characters (R15.2, R15.3). Pure drawing: no hooks, no classes, no animation (R15.8).
// Each prop is drawn around its own origin. The figure moves that origin to `anchor + offset`.
// Colours: the accent (props only), white, light grey and a dark outline. Every prop has the dark outline,
// so its shape stays readable at the small size used in the station (a Kiro is about 90 units tall).
import type { ReactElement, ReactNode } from 'react'
import type { PropId } from '../persona'
import type { PropPose } from './kiroExpressions'
import type { GHOST_ANCHORS } from './kiroGhost'

const OUT = '#1f2937'

export interface PropDef {
  id: PropId
  anchor: keyof typeof GHOST_ANCHORS
  offset: [number, number]
  /** `back` props are drawn before the body (the body covers their base), `front` props after the eyes. */
  layer: 'back' | 'front'
  draw: (accent: string, pose: PropPose) => ReactElement
}

const group = (id: PropId, children: ReactNode) => (
  <g data-prop={id} aria-hidden="true">{children}</g>
)

/** A line with a dark edge and an accent core. */
const stroke = (d: string, accent: string, w: number) => {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={OUT} strokeWidth={w + 3} />
      <path d={d} stroke={accent} strokeWidth={w} />
    </g>
  )
}

export const PROP_REGISTRY: Record<PropId, PropDef> = {
  clipboard: {
    id: 'clipboard', anchor: 'eyeLevelRight', offset: [-2, 24], layer: 'front',
    draw: (a, p) => group('clipboard', (
      <g transform={`rotate(${-8 + p.rot})`}>
        <rect x="-11" y="-14" width="22" height="28" rx="3" fill={a} stroke={OUT} strokeWidth="2.5" />
        <rect x="-7.5" y="-9" width="15" height="21" rx="1" fill="#ffffff" stroke={OUT} strokeWidth="1.5" />
        <path d="M-4.5 -3H4.5M-4.5 2H4.5M-4.5 7H1" stroke={OUT} strokeWidth="1.5" strokeLinecap="round" />
        <rect x="-5" y="-17" width="10" height="6" rx="2" fill="#d1d5db" stroke={OUT} strokeWidth="2" />
      </g>
    )),
  },

  glasses: {
    id: 'glasses', anchor: 'eyesCenter', offset: [0, 0], layer: 'front',
    draw: (a, p) => group('glasses', (
      <g transform={p.rot ? `rotate(${p.rot})` : undefined}>
        <ellipse cx="-7.4" cy="0" rx="7.6" ry="10" fill="none" stroke={OUT} strokeWidth="5.5" />
        <ellipse cx="7.4" cy="0" rx="7.6" ry="10" fill="none" stroke={OUT} strokeWidth="5.5" />
        <ellipse cx="-7.4" cy="0" rx="7.6" ry="10" fill="none" stroke={a} strokeWidth="2.5" />
        <ellipse cx="7.4" cy="0" rx="7.6" ry="10" fill="none" stroke={a} strokeWidth="2.5" />
        <path d="M-15 -2L-24 -4" stroke={OUT} strokeWidth="2.5" strokeLinecap="round" />
      </g>
    )),
  },

  antenna: {
    id: 'antenna', anchor: 'headTop', offset: [0, 0], layer: 'back',
    draw: (a, p) => group('antenna', (
      <g transform={p.rot ? `rotate(${p.rot})` : undefined}>
        {stroke("M0 4L-12 -27", a, 2.5)}
        {stroke("M0 4L12 -27", a, 2.5)}
        <circle cx="-12" cy="-28" r="4" fill={a} stroke={OUT} strokeWidth="2" />
        <circle cx="12" cy="-28" r="4" fill={a} stroke={OUT} strokeWidth="2" />
      </g>
    )),
  },

  parcel: {
    id: 'parcel', anchor: 'bottom', offset: [27, -19], layer: 'front',
    draw: (a, p) => group('parcel', (
      <g transform={p.rot ? `rotate(${p.rot})` : undefined}>
        <rect x="-14" y="-11" width="28" height="22" rx="2" fill={a} stroke={OUT} strokeWidth="2.5" />
        <rect x="-3" y="-11" width="6" height="22" fill="#ffffff" fillOpacity="0.8" stroke={OUT} strokeWidth="1.5" />
        <path d="M-14 -3H14" stroke={OUT} strokeWidth="1.5" />
      </g>
    )),
  },

  magnifier: {
    id: 'magnifier', anchor: 'eyeLevelRight', offset: [4, 14], layer: 'front',
    draw: (a, p) => group('magnifier', (
      <g transform={p.rot ? `rotate(${p.rot})` : undefined}>
        {stroke("M8 8L19 21", a, 4)}
        <circle r="11" fill="#ffffff" fillOpacity="0.4" stroke={OUT} strokeWidth="6" />
        <circle r="11" fill="none" stroke={a} strokeWidth="3" />
        <path d="M-5 -4Q-3 -7 1 -7" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
      </g>
    )),
  },

  headset: {
    id: 'headset', anchor: 'eyesCenter', offset: [0, 0], layer: 'front',
    draw: (a, p) => group('headset', (
      <g>
        {stroke("M-41.8 -8C-46 -44 28 -46 24.2 -8", a, 3)}
        <rect x="-47.5" y="-10" width="11.5" height="20" rx="5" fill={a} stroke={OUT} strokeWidth="2.5" />
        <rect x="18.5" y="-10" width="11.5" height="20" rx="5" fill={a} stroke={OUT} strokeWidth="2.5" />
        {/* The microphone arm tilts around the right ear cup. */}
        <g transform={`translate(24.2 6) rotate(${p.rot})`}>
          {stroke("M0 0C6 8 2 17 -9 19", a, 2.5)}
          <circle cx="-10" cy="19" r="4" fill={a} stroke={OUT} strokeWidth="2" />
        </g>
      </g>
    )),
  },

  helmet: {
    id: 'helmet', anchor: 'headTop', offset: [0, 0], layer: 'front',
    draw: (a, p) => group('helmet', (
      <g transform={p.rot ? `rotate(${p.rot})` : undefined}>
        <path d="M-27 12C-27 -2 -14 -4 0 -4C14 -4 27 -2 27 12Z" fill={a} stroke={OUT} strokeWidth="2.5" strokeLinejoin="round" />
        <rect x="-4" y="-4" width="8" height="14" fill="#ffffff" fillOpacity="0.55" stroke={OUT} strokeWidth="1.5" />
        <rect x="-32" y="8" width="64" height="8" rx="4" fill={a} stroke={OUT} strokeWidth="2.5" />
      </g>
    )),
  },

  wrench: {
    id: 'wrench', anchor: 'eyeLevelRight', offset: [3, 22], layer: 'front',
    draw: (a, p) => group('wrench', (
      <g transform={`rotate(${-30 + p.rot})`}>
        <path
          d="M-3 17L-3 -3L-9 -7L-9 -19L-4 -19L-4 -13L4 -13L4 -19L9 -19L9 -7L3 -3L3 17Q0 20 -3 17Z"
          fill={a} stroke={OUT} strokeWidth="2.5" strokeLinejoin="round"
        />
      </g>
    )),
  },

  beret: {
    id: 'beret', anchor: 'headTop', offset: [0, 0], layer: 'front',
    draw: (a, p) => group('beret', (
      <g transform={`rotate(${-8 + p.rot})`}>
        <ellipse cx="-2" cy="1" rx="29" ry="12" fill={a} stroke={OUT} strokeWidth="2.5" />
        <path d="M-2 -11L-1 -17" stroke={OUT} strokeWidth="4" strokeLinecap="round" />
        <circle cx="-1" cy="-17" r="2.5" fill={OUT} />
      </g>
    )),
  },

  brush: {
    id: 'brush', anchor: 'eyeLevelRight', offset: [4, 24], layer: 'front',
    draw: (a, p) => group('brush', (
      <g transform={`rotate(${28 + p.rot})`}>
        <rect x="-2.8" y="-4" width="5.6" height="27" rx="2.5" fill="#ffffff" stroke={OUT} strokeWidth="2" />
        <rect x="-3.6" y="-11" width="7.2" height="8" fill="#d1d5db" stroke={OUT} strokeWidth="2" />
        <path d="M-3.6 -11C-4 -23 0 -29 0 -29C0 -29 4 -23 3.6 -11Z" fill={a} stroke={OUT} strokeWidth="2" strokeLinejoin="round" />
      </g>
    )),
  },

  cap: {
    id: 'cap', anchor: 'headTop', offset: [0, 0], layer: 'front',
    draw: (a, p) => group('cap', (
      <g transform={p.rot ? `rotate(${p.rot})` : undefined}>
        <path d="M-26 11C-26 -7 -12 -12 3 -12C18 -12 28 -6 28 11Z" fill={a} stroke={OUT} strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M19 6L45 10Q47 15 41 15L19 14Z" fill={a} stroke={OUT} strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M-26 6H26" stroke={OUT} strokeWidth="1.5" />
        <circle cx="3" cy="-12" r="2.8" fill={OUT} />
      </g>
    )),
  },

  clapper: {
    id: 'clapper', anchor: 'eyeLevelRight', offset: [0, 24], layer: 'front',
    draw: (a, p) => group('clapper', (
      <g>
        <rect x="-14" y="-3" width="28" height="19" rx="2" fill={a} stroke={OUT} strokeWidth="2.5" />
        <path d="M-9 4H9M-9 10H4" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
        {/* The top stick turns around its left hinge: 0 is shut, a negative angle is open. */}
        <g transform={`translate(-14 -3) rotate(${p.rot})`}>
          <rect x="0" y="-9" width="28" height="8" rx="1.5" fill={OUT} stroke={OUT} strokeWidth="2" />
          <path d="M4 -8L8 -2M12 -8L16 -2M20 -8L24 -2" stroke="#ffffff" strokeWidth="2.5" />
        </g>
      </g>
    )),
  },

  popcorn: {
    id: 'popcorn', anchor: 'eyeLevelRight', offset: [-2, 24], layer: 'front',
    draw: (a, p) => group('popcorn', (
      <g transform={p.rot ? `rotate(${p.rot})` : undefined}>
        <g fill="#fef3c7" stroke={OUT} strokeWidth="1.8">
          <circle cx="-7" cy="-5" r="5" />
          <circle cx="1" cy="-9" r="5.5" />
          <circle cx="8" cy="-5" r="5" />
          <circle cx="0" cy="-3" r="4.5" />
        </g>
        <path d="M-12 -2H12L9 20H-9Z" fill={a} stroke={OUT} strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M-5 -2L-3.5 20M3.5 -2L3 20" stroke="#ffffff" strokeWidth="3" />
      </g>
    )),
  },

  remote: {
    id: 'remote', anchor: 'eyeLevelRight', offset: [2, 26], layer: 'front',
    draw: (a, p) => group('remote', (
      <g transform={`rotate(${14 + p.rot})`}>
        <rect x="-6" y="-15" width="12" height="30" rx="4" fill={a} stroke={OUT} strokeWidth="2.5" />
        <circle cx="0" cy="-8" r="2.6" fill="#ffffff" stroke={OUT} strokeWidth="1" />
        <circle cx="-2.5" cy="0" r="2" fill="#ffffff" stroke={OUT} strokeWidth="1" />
        <circle cx="2.5" cy="0" r="2" fill="#ffffff" stroke={OUT} strokeWidth="1" />
        <circle cx="0" cy="7" r="2" fill="#ffffff" stroke={OUT} strokeWidth="1" />
      </g>
    )),
  },

  cushion: {
    id: 'cushion', anchor: 'bottom', offset: [6, -21], layer: 'front',
    draw: (a, p) => group('cushion', (
      <g transform={p.rot ? `rotate(${p.rot})` : undefined}>
        <path
          d="M-19 -12Q0 -17 19 -12Q23 0 19 12Q0 17 -19 12Q-23 0 -19 -12Z"
          fill={a} stroke={OUT} strokeWidth="2.5" strokeLinejoin="round"
        />
        <circle r="2.8" fill="#ffffff" stroke={OUT} strokeWidth="1.5" />
        <path d="M-19 -12L-23 -16M19 -12L23 -16M-19 12L-23 16M19 12L23 16" stroke={OUT} strokeWidth="2" strokeLinecap="round" />
      </g>
    )),
  },
}
