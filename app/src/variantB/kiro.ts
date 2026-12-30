/**
 * Kiro palette for variant B (R8.1). Values are the public kiro.dev design tokens (purple and violet-tinted "prey"
 * scales) converted from HSL to hex. No logo or asset is copied. This is the only place B Kiro hex values live.
 * Pairs are checked in theme.test.ts.
 */
export const KIRO = {
  page: '#19161d',
  surface: '#211d25',
  raised: '#28242e',
  border: '#352f3d',
  borderStrong: '#5e5966',
  text: '#faf9fb',
  textMuted: '#c1bec6',
  accent: '#9147ff',
  accentHi: '#c59eff',
  accentDeep: '#622ab7',
  accentDeepest: '#471d86',
  tint: '#e0ccff',
  focus: '#c59eff',
} as const

export type ZoneId = 'broadcast' | 'agency' | 'production' | 'residential' | 'cloud' | 'park' | 'downtown'

export interface ZoneTone {
  /** Zone edge and legend chip: a graphic, 3:1 or better against the ground and the page. */
  edge: string
  /** Dark tint of the hue that fills the lots of the zone. */
  ground: string
  /** Lit roof face and the two shaded wall faces of the extruded blocks. */
  top: string
  left: string
  right: string
  /** District label text. Drawn with a page-coloured halo, 4.5:1 or better on the page and on the surface. */
  label: string
}

/**
 * City sub-palette (R8, R9): the zoning hues of the city map. Every hue stays in the purple, violet, magenta and teal range
 * of the Kiro palette and sits on the dark violet ground. Tones are the hue mixed with the page colour (ground, roof) or
 * with a darker violet (walls). Pairs are checked in city/palette.test.ts.
 */
export const CITY = {
  /** Land under the blocks, the slab sides and the roads. */
  land: '#211d25',
  slabSide: '#120f18',
  road: '#2f2a37',
  roadEdge: '#5e5966',
  lane: '#e0ccff',
  zone: {
    broadcast: { edge: '#ff5fb8', ground: '#47253c', top: '#e356a5', left: '#6c2d55', right: '#a03f78', label: '#ff97d1' },
    agency: { edge: '#a974ff', ground: '#36294a', top: '#9869e4', left: '#4b3570', right: '#6d4ca3', label: '#c7a5ff' },
    production: { edge: '#5a74ff', ground: '#26294a', top: '#5269e4', left: '#2d3570', right: '#3d4ca3', label: '#94a5ff' },
    residential: { edge: '#e0ccff', ground: '#413a4a', top: '#c8b6e4', left: '#605770', right: '#8e80a3', label: '#ebdeff' },
    cloud: { edge: '#35c9e8', ground: '#1f3a46', top: '#32b4d0', left: '#1f5667', right: '#277f95', label: '#7cdcf0' },
    park: { edge: '#44c9a0', ground: '#223a37', top: '#3fb490', left: '#25564c', right: '#307f6a', label: '#85dcc1' },
    downtown: { edge: '#a39eb0', ground: '#35313a', top: '#928e9e', left: '#494552', right: '#696573', label: '#c3c0cc' },
  } satisfies Record<ZoneId, ZoneTone>,
} as const

export type RoomTheme = 'broadcast' | 'agency' | 'production' | 'residential' | 'cloud'
export interface RoomTone {
  /** Floor tiles (two tones in a checker), the two back walls, and the trim line along their feet and tops. */
  floor: string
  floorAlt: string
  back: string
  left: string
  trim: string
}
/** The three lit faces of a piece of furniture: roof, face towards +gx and face towards +gy. */
export interface Mat { top: string; right: string; left: string }
export type MatId = 'pale' | 'violet' | 'pink' | 'teal' | 'blue' | 'slate' | 'leaf' | 'dark'

/**
 * Room sub-palette (R11.4): the interiors of the cutaway. Floors and walls are dark tints of each zone hue; furniture is
 * lighter so it stands out from them. Pairs are checked in city/rooms.test.ts: trim and furniture tops 3:1 against the
 * floor and walls they sit on, screen text 4.5:1.
 */
export const ROOM = {
  ink: CITY.slabSide,
  theme: {
    broadcast: { floor: '#47253c', floorAlt: '#512b45', back: '#6c2d55', left: '#55223f', trim: '#ff97d1' },
    agency: { floor: '#36294a', floorAlt: '#40305a', back: '#4b3570', left: '#3b2a5a', trim: '#c7a5ff' },
    production: { floor: '#26294a', floorAlt: '#2e3258', back: '#2d3570', left: '#232a5a', trim: '#94a5ff' },
    residential: { floor: '#322c3a', floorAlt: '#3b3444', back: '#4a4256', left: '#3b3447', trim: '#ebdeff' },
    cloud: { floor: '#1f3a46', floorAlt: '#264856', back: '#1f5667', left: '#18424f', trim: '#7cdcf0' },
  } satisfies Record<RoomTheme, RoomTone>,
  mat: {
    pale: { top: '#e0ccff', right: '#b79be6', left: '#8d72c0' },
    violet: { top: '#c59eff', right: '#7f56c8', left: '#5f3fa0' },
    pink: { top: '#ff7cc4', right: '#e356a5', left: '#a03f78' },
    teal: { top: '#7cdcf0', right: '#32b4d0', left: '#277f95' },
    blue: { top: '#94a5ff', right: '#5269e4', left: '#3d4ca3' },
    slate: { top: '#c3c0cc', right: '#928e9e', left: '#696573' },
    leaf: { top: '#85dcc1', right: '#3fb490', left: '#307f6a' },
    dark: { top: '#5e5966', right: '#3f3a47', left: '#2b2733' },
  } satisfies Record<MatId, Mat>,
  /** Window glass and clouds, a lit screen, a screen that is off, the rug and its border. */
  glass: '#32b4d0',
  cloudPuff: '#e0ccff',
  screen: '#7cdcf0',
  screenAlt: '#c59eff',
  screenOff: '#120f18',
  rug: '#471d86',
  rugEdge: '#622ab7',
} as const
