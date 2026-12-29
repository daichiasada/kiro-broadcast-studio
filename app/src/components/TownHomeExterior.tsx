import { HOUSE_BOX, type HouseId } from '../town/layout'
import { BLOOMS, PLATE_DOTS, PUFFS, homeItems } from '../town/homeexterior'
import { PALETTE } from '../town/palette'
import { C, L, R } from './townShapes'

const HOUSES = Object.keys(HOUSE_BOX) as HouseId[]

/** Smoke puffs, number plates, flower boxes, doormats and nameplates of the homes. Static decoration: no state, no events, no animation, no text. */
export function TownHomeExterior() {
  const c = PALETTE.homeExterior
  return (
    <g aria-hidden="true" pointerEvents="none">
      {HOUSES.flatMap((id) =>
        homeItems(id).map(({ kind, box: b }) => {
          const k = `${id}${kind}`
          if (kind === 'smoke') return <g key={k}>{PUFFS.map((p, i) => C(b.x + p.x, b.y + p.y, p.r, c.smoke, c.smokeEdge, 0.6, i))}</g>
          if (kind === 'numberPlate') return <g key={k}>{R(b.x, b.y, b.w, b.h, c.plate, 1.5, c.plateEdge, 1)}{PLATE_DOTS.map((d, i) => C(b.x + d, b.y + b.h / 2, 1, c.dot, undefined, undefined, i))}</g>
          if (kind === 'flowerBox') return <g key={k}>{BLOOMS.map((d, i) => C(b.x + d, b.y + 1.5, 1.2, c.blooms[i], c.stem, 0.4, i))}{R(b.x, b.y + 3, b.w, 3, c.box, 0.5, c.boxEdge, 0.6)}</g>
          if (kind === 'doormat') return <g key={k}>{R(b.x, b.y, b.w, b.h, c.mat, 1, c.matEdge, 0.8)}{L(b.x + 1.5, b.y + b.h / 2, b.x + b.w - 1.5, b.y + b.h / 2, c.matStripe, 0.8)}</g>
          return <g key={k}>{L(b.x + b.w / 2, b.y + 3, b.x + b.w / 2, b.y + b.h, c.boxEdge, 1)}{R(b.x, b.y, b.w, 3.5, c.plate, 0.8, c.plateEdge, 0.6)}</g>
        }),
      )}
    </g>
  )
}
