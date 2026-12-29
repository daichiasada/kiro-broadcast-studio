// Every colour of the town art lives here (R16.6), so a night set can be added later (backlog A1).
// Kiro figure files keep their own fixed colours (R15.3) and are not part of this module.

export const PALETTE = {
  sky: '#dbeafe',
  cloud: '#ffffff',
  ground: '#e6efd5',
  street: '#4b5563',
  streetMark: '#f9fafb',
  sidewalk: '#d1d5db',
  tree: '#86c78f',
  trunk: '#7a5230',
  building: {
    agency: '#fff0e0',
    production: '#fde8f1',
    station: '#e3f2fd',
  },
  roof: '#a3aab5',
  towerBody: '#e5e7eb',
  roofSky: { unit: '#d1d5db', unitDark: '#6b7280', tank: '#9ca3af', dish: '#f3f4f6', chimney: '#b45309', sun: '#fcd34d' },
  tileProps: { body: '#9ca3af', slot: '#4b5563', led: '#22c55e', cable: '#374151' },
  signage: { body: '#9ca3af', slot: '#4b5563', dish: '#f3f4f6', lamp: '#fcd34d', beacon: '#ef4444' },
  park: { rim: '#d9efe0', water: '#7cc4e8', waterDark: '#4f9fcc', pad: '#4d9a5f', wood: '#a16207', woodDark: '#78450b', stone: '#d1d5db', stoneDark: '#9ca3af', jet: '#e0f2fe', reed: '#65a30d', reedHead: '#78350f' },
  flags: { pole: '#6b7280', string: '#4b5563', pennants: ['#ef4444', '#fcd34d', '#3b82f6', '#22c55e'], flags: ['#ef4444', '#3b82f6', '#fcd34d'], banner: '#8b5cf6', bannerTrim: '#fcd34d' },
  posters: { papers: ['#f87171', '#60a5fa', '#fcd34d', '#a78bfa'], bar: '#ffffff', star: '#fef3c7', frame: '#6b7280', cork: '#c08a4f', corkEdge: '#8a5a2b', notes: ['#fef9c3', '#fecaca', '#bfdbfe'], pin: '#ef4444', clockFace: '#ffffff', clockRim: '#4b5563', hand: '#1f2937' },
  plants: { soil: '#7a5230', soilEdge: '#5b3a1e', hedge: '#4d9a5f', hedgeLight: '#7cc48a', hedgeEdge: '#2f6b3d', shrub: '#5fae6e', shrubLight: '#8fd19b', pot: '#c2703d', potEdge: '#8a4a22', stem: '#2f6b3d', blooms: ['#ef4444', '#fcd34d', '#f472b6', '#a78bfa', '#ffffff'] },
  lines: { pole: '#8a7a66', wire: '#6b7280', pipe: '#8d96a3' },
  house: '#fff4d6',
  window: '#bfdbfe',
  tvGlow: {
    show: '#fde68a',
    cm: '#bbf7d0',
    standby: '#e5e7eb',
    news: '#fcd34d',
  },
  signal: {
    on: '#15803d',
    news: '#b45309',
    off: '#6b7280',
  },
  tile: { on: '#16a34a', warn: '#d97706', off: '#6b7280', alert: '#dc2626' },
  masterRoom: { desk: '#6b7280', deskEdge: '#374151', screen: '#1f2937', screenGlow: '#38bdf8', lampOn: '#b91c1c', lampText: '#ffffff' },
  breakCorner: { sofa: '#7c3aed', sofaDark: '#5b21b6', machine: '#4b5563', machineDark: '#1f2937', cup: '#f9fafb', lamp: '#22c55e', pot: '#b45309', leaf: '#15803d' },
  tape: '#f59e0b',
  tapeEdge: '#92400e',
  reel: '#6366f1',
  reelEdge: '#1e1b4b',
  rackFill: '#fef3c7',
  rackEdge: '#a16207',
  reportAgency: '#6d28d9',
  reportProduction: '#be185d',
  emergency: '#dc2626',
  cardFill: '#ffffff',
  bench: '#a16207',
  interior: { desk: '#d6b98c', screen: '#1f2937', screenGlow: '#38bdf8', board: '#fde68a', note: '#fca5a5', noteAlt: '#93c5fd', pot: '#b45309', leaf: '#4ade80', camera: '#9ca3af', clapper: '#e5e7eb', clapperTop: '#374151' },
  text: '#111827',
  outline: '#4b5563',
  focus: '#1d4ed8',
  // Focus colour of the service tiles and the Kiro glow. The same hex is in src/index.css (palette.test.ts checks they match).
  focusAlt: '#7c3aed',
  scenery: { crosswalk: '#f9fafb', bedSoil: '#92400e', flowers: ['#f472b6', '#fbbf24', '#c084fc'], leaf: '#4d9a5b', lampPost: '#4b5563', lampGlow: '#fde68a', signBoard: '#ffffff' },
  facade: { awning: '#f87171', awningAlt: '#ffffff', door: '#92400e', knob: '#fcd34d', frame: '#6b7280', shutter: '#15803d' },
  groundDetails: { tuft: '#9cc47e', speck: '#b9cea0', slab: '#e5e7eb', slabEdge: '#9ca3af', gravel: '#d6cfc0', pebble: '#a8a091', kerb: '#cbd5e1' },
  streetProps: { metal: '#6b7280', glass: '#bfdbfe', roof: '#9ca3af', signPlate: '#2563eb', can: '#4b5563', fence: '#f3e9d2' },
} as const

export type PairKind = 'text' | 'outline' | 'focus' | 'tv'

export interface TextPair {
  name: string
  kind: PairKind
  fg: string
  bg: string
  /** Minimum contrast ratio: 4.5 for text (WCAG 1.4.3), 3 for outlines, focus rings and TV state text (1.4.11). */
  min: number
}

const text = (name: string, bg: string): TextPair => ({ name: `text on ${name}`, kind: 'text', fg: PALETTE.text, bg, min: 4.5 })
const outline = (name: string, bg: string): TextPair => ({ name: `outline on ${name}`, kind: 'outline', fg: PALETTE.outline, bg, min: 3 })
const focus = (name: string, bg: string): TextPair => ({ name: `focus ring on ${name}`, kind: 'focus', fg: PALETTE.focus, bg, min: 3 })
const tv = (name: string, bg: string): TextPair => ({ name: `TV state text on ${name}`, kind: 'tv', fg: PALETTE.text, bg, min: 3 })

export const TEXT_PAIRS: TextPair[] = [
  { name: 'on air lamp', kind: 'text', fg: PALETTE.masterRoom.lampText, bg: PALETTE.masterRoom.lampOn, min: 4.5 },
  text('sky', PALETTE.sky),
  text('cloud', PALETTE.cloud),
  text('ground', PALETTE.ground),
  text('sidewalk', PALETTE.sidewalk),
  text('agency', PALETTE.building.agency),
  text('production', PALETTE.building.production),
  text('station', PALETTE.building.station),
  text('floor plate', PALETTE.cardFill),
  text('house', PALETTE.house),
  text('window', PALETTE.window),
  { name: 'sign text on street', kind: 'text', fg: PALETTE.streetMark, bg: PALETTE.street, min: 4.5 },
  outline('sky', PALETTE.sky),
  outline('ground', PALETTE.ground),
  outline('agency', PALETTE.building.agency),
  outline('production', PALETTE.building.production),
  outline('station', PALETTE.building.station),
  outline('house', PALETTE.house),
  focus('sky', PALETTE.sky),
  focus('cloud', PALETTE.cloud),
  focus('ground', PALETTE.ground),
  focus('agency', PALETTE.building.agency),
  focus('production', PALETTE.building.production),
  focus('station', PALETTE.building.station),
  focus('house', PALETTE.house),
  focus('window', PALETTE.window),
  outline('roof', PALETTE.roof),
  { name: 'reel edge on reel', kind: 'outline', fg: PALETTE.reelEdge, bg: PALETTE.reel, min: 3 },
  { name: 'signal on vs tower body', kind: 'outline', fg: PALETTE.signal.on, bg: PALETTE.towerBody, min: 3 },
  { name: 'signal news vs tower body', kind: 'outline', fg: PALETTE.signal.news, bg: PALETTE.towerBody, min: 3 },
  { name: 'signal off vs tower body', kind: 'outline', fg: PALETTE.signal.off, bg: PALETTE.towerBody, min: 3 },
  { name: 'alt focus on cloud', kind: 'focus', fg: PALETTE.focusAlt, bg: PALETTE.cloud, min: 3 },
  { name: 'alt focus on sky', kind: 'focus', fg: PALETTE.focusAlt, bg: PALETTE.sky, min: 3 },
  { name: 'alt focus on ground', kind: 'focus', fg: PALETTE.focusAlt, bg: PALETTE.ground, min: 3 },
  { name: 'alt focus on window', kind: 'focus', fg: PALETTE.focusAlt, bg: PALETTE.window, min: 3 },
  tv('SHOW', PALETTE.tvGlow.show),
  tv('CM', PALETTE.tvGlow.cm),
  tv('STANDBY', PALETTE.tvGlow.standby),
  tv('NEWS', PALETTE.tvGlow.news),
  { name: 'signal on vs sky', kind: 'outline', fg: PALETTE.signal.on, bg: PALETTE.sky, min: 3 },
  { name: 'signal news vs sky', kind: 'outline', fg: PALETTE.signal.news, bg: PALETTE.sky, min: 3 },
  { name: 'signal off vs sky', kind: 'outline', fg: PALETTE.signal.off, bg: PALETTE.sky, min: 3 },
  { name: 'signpost text on sign board', kind: 'text', fg: PALETTE.text, bg: PALETTE.scenery.signBoard, min: 4.5 },
]

function channel(v: number): number {
  const c = v / 255
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

function luminance(hex: string): number {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex)
  if (!m) throw new Error(`Not a hex colour: ${hex}`)
  const h = m[1].length === 3 ? m[1].replace(/./g, (c) => c + c) : m[1]
  const [r, g, b] = [0, 2, 4].map((i) => channel(parseInt(h.slice(i, i + 2), 16)))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG 2.x contrast ratio between two hex colours, from 1 to 21. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}
