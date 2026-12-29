// Details around the building signs (decoration only, no behaviour, no timers): a thin glow edging, bolts, cable clips,
// small stickers and hanging hours plates (no text, just bars) at the company names, the station name bar, the On air
// sign and the service tiles. Pure data in SVG units of the town view box. Every item sits beside a text, never on it
// (signdetail.test.ts checks the text boxes, the Kiro hit boxes, the doors and the other decorations).
import { SERVICES } from '../awsServices'
import { BUILDING_BOX, SIGN_BOX, STATION_NAME_BOX, bx, labelCard, type Box, type TownBuildingId } from './layout'
import { tileBox } from './tileprops'

export type SignDetailKind = 'bolt' | 'clip' | 'sticker' | 'plate' | 'frame' | 'line'
/** `owner` is the building whose cutaway hides the item, or null when it stays visible. A frame box is its outer edge. */
export interface SignDetail { id: string; kind: SignDetailKind; box: Box; owner: TownBuildingId | null }

export const BOLT = 3
export const PLATE = { w: 14, h: 10, chain: 3 }
/** Width of the glow edging stroke. */
export const GLOW_W = 1

const bolt = (id: string, x: number, y: number, owner: TownBuildingId | null = null): SignDetail => ({ id, kind: 'bolt', box: bx(x, y, BOLT, BOLT), owner })
const plate = (id: string, x: number, y: number, owner: TownBuildingId): SignDetail => ({ id, kind: 'plate', box: bx(x, y, PLATE.w, PLATE.h), owner })
const clip = (id: string, x: number, y: number, owner: TownBuildingId | null = null): SignDetail => ({ id, kind: 'clip', box: bx(x, y, 6, 3), owner })
const sticker = (id: string, x: number, y: number, owner: TownBuildingId | null = null): SignDetail => ({ id, kind: 'sticker', box: bx(x, y, 7, 7), owner })

/**
 * Company names: the name is centred in the roof band (x + 120, baseline y + 26, 18 px bold), so it is wider than the label card
 * (PRODUCTION COMPANY measures about 217 units). The details stay in the 8 units either side of the conservative text extent
 * (see facadeTextBox), above it (top edge) and below it: a bolt and a sticker in the top corners, a glow line along the top
 * edge, a plate hanging under the right end of the band.
 */
const company = (k: 'agency' | 'production'): SignDetail[] => {
  const b = BUILDING_BOX[k]
  const card = labelCard(k)
  return [
    bolt(`${k}-bolt`, b.x + 4, b.y + 4, k),
    sticker(`${k}-sticker`, b.x + b.w - 11, b.y + 2, k),
    { id: `${k}-glow`, kind: 'line', box: bx(card.x, b.y + 2, card.w - 40, GLOW_W), owner: k },
    plate(`${k}-plate`, b.x + b.w - 17, b.y + 32, k),
  ]
}

/** Conservative box of a centred 18 px bold name in the roof band: `em` is the glyph width per character in em (about 0.68 for capitals, 0.54 for mixed case). */
export const facadeTextBox = (b: Box, text: string, em: number, baseline: number, size = 18): Box => {
  const w = Math.ceil(text.length * em * size)
  return { x: b.x + b.w / 2 - w / 2, y: b.y + baseline - 14, w, h: 19 }
}

/** Station name bar: bolts at the band corners, stickers and a cable clip beside the text, a glow line under it. */
const station: SignDetail[] = [
  bolt('station-boltL', 355, 236, 'station'),
  bolt('station-boltR', 762, 236, 'station'),
  sticker('station-stickerL', 458, 241, 'station'),
  clip('station-clipR', 650, 241, 'station'),
  sticker('station-stickerR', 660, 241, 'station'),
  { id: 'station-glow', kind: 'line', box: bx(STATION_NAME_BOX.x, 259, STATION_NAME_BOX.w, GLOW_W), owner: 'station' },
]

/** The On air sign: a glow frame 2 to 3 units outside its outline and a bolt at each top corner and two on the roof side of the bottom edge. */
const sign: SignDetail[] = [
  { id: 'sign-glow', kind: 'frame', box: { x: SIGN_BOX.x - 3, y: SIGN_BOX.y - 3, w: SIGN_BOX.w + 6, h: SIGN_BOX.h + 6 }, owner: null },
  bolt('sign-boltTL', SIGN_BOX.x - 8, SIGN_BOX.y - 5),
  bolt('sign-boltTR', SIGN_BOX.x + SIGN_BOX.w + 5, SIGN_BOX.y - 5),
  bolt('sign-boltBL', SIGN_BOX.x + 24, SIGN_BOX.y + SIGN_BOX.h + 3),
  bolt('sign-boltBR', SIGN_BOX.x + SIGN_BOX.w - 27, SIGN_BOX.y + SIGN_BOX.h + 3),
]

/** Service tiles: a glow line 3 units inside the top and bottom edge, a bolt in each top corner and a cable clip on the top edge. The sides stay free for the text. */
const tiles = (): SignDetail[] =>
  SERVICES.flatMap((_, i) => {
    const t = tileBox(i)
    return [
      { id: `tile${i}-glowT`, kind: 'line' as const, box: bx(t.x + 12, t.y + 3, t.w - 24, GLOW_W), owner: null },
      { id: `tile${i}-glowB`, kind: 'line' as const, box: bx(t.x + 12, t.y + t.h - 4, t.w - 24, GLOW_W), owner: null },
      bolt(`tile${i}-boltTL`, t.x + 5, t.y + 5),
      bolt(`tile${i}-boltTR`, t.x + t.w - 8, t.y + 5),
      clip(`tile${i}-clip`, t.x + t.w / 2 - 3, t.y + 4),
    ]
  })

export const signDetails = (): SignDetail[] => [...company('agency'), ...company('production'), ...station, ...sign, ...tiles()]

/** The four edge strips of a frame (the stroke is GLOW_W wide and sits inside the box). */
export const frameStrips = ({ x, y, w, h }: Box): Box[] => [bx(x, y, w, GLOW_W), bx(x, y + h - GLOW_W, w, GLOW_W), bx(x, y + GLOW_W, GLOW_W, h - 2 * GLOW_W), bx(x + w - GLOW_W, y + GLOW_W, GLOW_W, h - 2 * GLOW_W)]

/** Every drawn box for overlap checks. A frame counts as its four edge strips, not its hollow middle. */
export const signDetailBoxes = (): { id: string; box: Box }[] =>
  signDetails().flatMap((d) => (d.kind === 'frame' ? frameStrips(d.box).map((box, i) => ({ id: `${d.id}${i}`, box })) : [{ id: d.id, box: d.box }]))
