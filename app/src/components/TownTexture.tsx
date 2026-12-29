import type { TownBuildingId } from '../town/layout'
import { PALETTE } from '../town/palette'
import { BRICK_LEN, BRICK_ROW, TEXTURE_OPACITY, textureItems, type TextureItem } from '../town/texture'
import { G, L, P, R } from './townShapes'

const ITEMS = textureItems()
const HOUSE_ITEMS = ITEMS.filter((t) => t.id.startsWith('home'))
const BUILDING_IDS: TownBuildingId[] = ['agency', 'production', 'station']
const t = PALETTE.texture

/** Brick rows: a line under each row and a joint every BRICK_LEN, shifted by half on every other row. */
const brickPath = ({ x, y, w, h }: TextureItem['box']) => {
  let d = ''
  for (let r = 0; r * BRICK_ROW < h; r++) {
    const top = y + r * BRICK_ROW
    if (r > 0) d += `M${x} ${top}h${w}`
    for (let jx = x + (r % 2 ? BRICK_LEN / 2 : BRICK_LEN); jx < x + w; jx += BRICK_LEN) d += `M${jx} ${top}v${Math.min(BRICK_ROW, y + h - top)}`
  }
  return d
}

function Shape({ item }: { item: TextureItem }) {
  const { x, y, w, h } = item.box
  switch (item.kind) {
    case 'streak':
      // A wide and a thin pale band slanting from the top right to the bottom left of the glass.
      return (
        <>
          {G(`${x + w * 0.5},${y} ${x + w * 0.8},${y} ${x + w * 0.3},${y + h} ${x},${y + h}`, t.glass)}
          {G(`${x + w * 0.88},${y} ${x + w},${y} ${x + w * 0.5},${y + h} ${x + w * 0.38},${y + h}`, t.glass)}
        </>
      )
    case 'brick':
      return P(brickPath(item.box), 'none', t.brick, 0.8)
    case 'sill':
      return R(x, y, w, h, t.sill)
    case 'roof':
      // The left slope in shade, with two rows of tiles running down it.
      return (
        <>
          {G(`${x},${y + h} ${x + w},${y} ${x + w},${y + h}`, t.shade)}
          {[0.4, 0.7].map((f) => L(x + w * (1 - f), y + h * f, x + w, y + h * f, t.shade, 1, undefined, f))}
        </>
      )
    case 'tiles':
      return (
        <>
          {R(x, y, w, h, t.shade)}
          {P(Array.from({ length: Math.floor(w / 8) }, (_, i) => `M${x + 8 * (i + 1)} ${y}v${h}`).join(''), 'none', t.shade, 1)}
        </>
      )
  }
}

const Item = ({ item }: { item: TextureItem }) => <g opacity={TEXTURE_OPACITY[item.kind]}><Shape item={item} /></g>

/**
 * Glass reflection streaks, brick rows, sills and roof shading on the buildings and houses. Decoration only:
 * static, no state, no events, low opacity. A building that is open (cutaway) shows none, like its facade.
 */
export function TownTexture({ openBuilding = null }: { openBuilding?: TownBuildingId | null }) {
  return (
    <g aria-hidden="true" pointerEvents="none">
      {BUILDING_IDS.filter((id) => id !== openBuilding).map((id) => (
        <g key={id}>{ITEMS.filter((i) => i.id.startsWith(`${id}-`)).map((i) => <Item key={i.id} item={i} />)}</g>
      ))}
      {HOUSE_ITEMS.map((i) => <Item key={i.id} item={i} />)}
    </g>
  )
}
