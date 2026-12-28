import type { Tile } from '../awsServices'
import { PALETTE } from '../town/palette'
import { SKY_BOX } from '../town/layout'

/** The sky band: backdrop and clouds. Engineer Kiro stands on the middle cloud. */
export function SkyBackdrop() {
  return (
    <g data-sky aria-hidden="true">
      <rect x={SKY_BOX.x} y={SKY_BOX.y} width={SKY_BOX.w} height={SKY_BOX.h} fill={PALETTE.sky} />
      <g fill={PALETTE.cloud} stroke={PALETTE.outline} strokeWidth="1">
        <ellipse cx="600" cy="104" rx="120" ry="18" />
        <ellipse cx="545" cy="94" rx="50" ry="20" />
        <ellipse cx="665" cy="94" rx="56" ry="20" />
        <ellipse cx="1010" cy="44" rx="80" ry="15" />
        <ellipse cx="190" cy="60" rx="76" ry="15" />
      </g>
    </g>
  )
}

const TILE_W = 168
const TILE_H = 56
const TILE_Y = 116
const TILE_GAP = 3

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
            <rect x={x} y={TILE_Y} width={TILE_W} height={TILE_H} rx="8" fill={PALETTE.cardFill} stroke={isSel ? PALETTE.focus : color} strokeWidth={isSel ? 4 : 3} />
            <circle cx={x + 14} cy={TILE_Y + TILE_H / 2} r="6" fill={color} className={t.state === 'alert' ? 'beacon-alert' : undefined} />
            <text x={x + 26} y={TILE_Y + 23} fontSize="16" fontWeight="700" fill={PALETTE.text}>{t.name}</text>
            <text x={x + 26} y={TILE_Y + 46} fontSize="16" fill={PALETTE.text}>{t.sub}</text>
          </g>
        )
      })}
    </>
  )
}
