import type { TownBuildingId } from '../town/layout'
import { PALETTE } from '../town/palette'
import { GLOW_W, PLATE, signDetails, type SignDetail } from '../town/signdetail'
import { C, L, R } from './townShapes'

const ITEMS = signDetails()
const d = PALETTE.signDetail

function Shape({ item, k }: { item: SignDetail; k: number }) {
  const { x, y, w, h } = item.box
  switch (item.kind) {
    case 'bolt':
      return C(x + w / 2, y + h / 2, w / 2, d.bolt, undefined, undefined, k)
    case 'clip':
      return R(x, y, w, h, d.clip, 1, undefined, undefined, k)
    case 'sticker':
      return <g key={k}>{C(x + w / 2, y + h / 2, w / 2, d.sticker)}{C(x + w / 2, y + h / 2, w / 5, d.stickerAlt)}</g>
    case 'plate':
      // Two short chains, a small board and two bars that stand for the opening hours.
      return (
        <g key={k}>
          {L(x + 3, y, x + 3, y + PLATE.chain, d.chain, 0.8)}
          {L(x + w - 3, y, x + w - 3, y + PLATE.chain, d.chain, 0.8)}
          {R(x + 0.5, y + PLATE.chain + 0.5, w - 1, h - PLATE.chain - 1, d.plate, 1, d.plateEdge, 1)}
          {R(x + 2.5, y + PLATE.chain + 2, w - 5, 1, d.bar)}
          {R(x + 4.5, y + PLATE.chain + 4, w - 9, 1, d.bar)}
        </g>
      )
    case 'line':
      return R(x, y, w, h, d.glow, undefined, undefined, undefined, k)
    case 'frame':
      return R(x + GLOW_W / 2, y + GLOW_W / 2, w - GLOW_W, h - GLOW_W, 'none', 5, d.glow, GLOW_W, k)
  }
}

/**
 * Glow edging, bolts, cable clips, stickers and hours plates at the building signs, the On air sign and the service
 * tiles. Decoration only: static, no state, no events. The items of a building that is open (cutaway) are hidden like its sign.
 */
export function TownSignDetail({ openBuilding = null }: { openBuilding?: TownBuildingId | null }) {
  return (
    <g aria-hidden="true" pointerEvents="none">
      {ITEMS.map((item, k) => (item.owner !== null && item.owner === openBuilding ? null : <Shape key={item.id} item={item} k={k} />))}
    </g>
  )
}
