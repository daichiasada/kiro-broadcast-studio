import type { Tile } from '../awsServices'
import { PALETTE } from '../town/palette'
import { E, R } from './townShapes'
import { SKY_BOX } from '../town/layout'
import { MAIN_CLOUDS, cloudShade } from '../town/skyextras'

/** The sky band: backdrop and clouds. Engineer Kiro stands on the middle cloud. */
export function SkyBackdrop() {
  return (
    <g data-sky aria-hidden="true">
      {R(SKY_BOX.x, SKY_BOX.y, SKY_BOX.w, SKY_BOX.h, PALETTE.sky)}
      <g fill={PALETTE.cloud} stroke={PALETTE.outline} strokeWidth="1">
        {MAIN_CLOUDS.map((c, i) => E(c.cx, c.cy, c.rx, c.ry, undefined, undefined, undefined, i))}
      </g>
      <g fill={PALETTE.skyExtras.shade}>
        {MAIN_CLOUDS.map((c, i) => { const s = cloudShade(c); return E(s.cx, s.cy, s.rx, s.ry, undefined, undefined, undefined, i) })}
      </g>
    </g>
  )
}

const TILE_W = 168
const TILE_H = 56
const TILE_Y = 116
const TILE_GAP = 2

/** The seven service tiles in one row (R14). Text only, no service icons. */
export function ServiceTiles({ tiles, selected, onSelect }: { tiles: Tile[]; selected: string | null; onSelect: (id: string) => void }) {
  const x0 = (SKY_BOX.w - (tiles.length * TILE_W + (tiles.length - 1) * TILE_GAP)) / 2
  return (
    <>
      <text x="20" y="30" fontSize="18" fontWeight="700" fill={PALETTE.text} aria-hidden="true">THE CLOUD · AWS services this world runs on</text>
      {tiles.map((t, i) => {
        const x = x0 + i * (TILE_W + TILE_GAP)
        const color = PALETTE.tile[t.state]
        const isSel = selected === `svc:${t.id}`
        const pick = () => onSelect(`svc:${t.id}`)
        return (
          <g
            key={t.id}
            role="button"
            tabIndex={0}
            aria-label={`${t.name}: ${t.sub}`}
            className="svc-tile"
            onClick={pick}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                pick()
              }
            }}
          >
            {R(x, TILE_Y, TILE_W, TILE_H, PALETTE.cardFill, 8, isSel ? PALETTE.focus : color, isSel ? 4 : 3)}
            <circle cx={x + 14} cy={TILE_Y + TILE_H / 2} r="6" fill={color} className={t.state === 'alert' ? 'beacon-alert' : undefined} />
            <text x={x + 22} y={TILE_Y + 23} fontSize="17" fontWeight="700" fill={PALETTE.text}>{t.name}</text>
            <text x={x + 22} y={TILE_Y + 46} fontSize="17" fill={PALETTE.text}>{t.sub}</text>
          </g>
        )
      })}
    </>
  )
}
