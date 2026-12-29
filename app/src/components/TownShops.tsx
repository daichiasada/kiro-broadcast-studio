import { FLOWER_R, FLOWERS, SHOP_STROKE, STREET_SIGNS, WINDOW_BOXES } from '../town/shops'
import type { TownBuildingId } from '../town/layout'
import { PALETTE } from '../town/palette'
import { C, G, R } from './townShapes'

const h = SHOP_STROKE / 2
const dots = [PALETTE.shop.flowerA, PALETTE.shop.flowerB, PALETTE.shop.flowerC]

/**
 * Flower boxes under the windows of the company buildings and A-frame signs beside the doors.
 * Decoration only: static, no text, no state, no events. An open (cutaway) building shows no box, like its facade.
 */
export function TownShops({ openBuilding = null }: { openBuilding?: TownBuildingId | null }) {
  const c = PALETTE.shop
  return (
    <g aria-hidden="true" pointerEvents="none">
      {WINDOW_BOXES.filter((w) => w.building !== openBuilding).map(({ box }, i) => (
        <g key={i}>
          {R(box.x + h, box.y + h, box.w - 1, box.h - 1, c.soil, 1, PALETTE.outline, SHOP_STROKE)}
          {Array.from({ length: FLOWERS }, (_, n) => C(box.x + box.w / (FLOWERS + 1) * (n + 1), box.y + FLOWER_R, FLOWER_R, dots[n % dots.length], undefined, undefined, n))}
        </g>
      ))}
      {STREET_SIGNS.map((b, i) => (
        <g key={i}>
          {G(`${b.x + h},${b.y + b.h - h} ${b.x + b.w / 2},${b.y + h} ${b.x + b.w - h},${b.y + b.h - h}`, c.signBoard, PALETTE.outline, SHOP_STROKE)}
          {R(b.x + b.w / 2 - 2, b.y + 3.5, 4, 2.5, c.signPlate)}
        </g>
      ))}
    </g>
  )
}
