import { INTERIOR_PROPS, interiorFloor, type InteriorId, type Prop } from '../town/interiors'
import { PALETTE } from '../town/palette'
import { RADIUS, SLOT_RADIUS, STROKE, inset } from '../town/style'
import { C, G, L, P, R, RB } from './townShapes'

const IDS = Object.keys(INTERIOR_PROPS) as InteriorId[]
const BOTTOM_R = 5

/** The floor band of a company room: flat floor colour with rounded bottom corners, and a line where it meets the wall. */
function FloorBand({ id }: { id: InteriorId }) {
  const b = interiorFloor(id)
  const x = b.x + 1
  const w = b.w - 2
  const bottom = b.y + b.h - 1
  return (
    <g>
      {P(`M${x} ${b.y}H${x + w}V${bottom - BOTTOM_R}Q${x + w} ${bottom} ${x + w - BOTTOM_R} ${bottom}H${x + BOTTOM_R}Q${x} ${bottom} ${x} ${bottom - BOTTOM_R}Z`, PALETTE.interior.floor)}
      {L(x, b.y, x + w, b.y, PALETTE.outline, STROKE)}
    </g>
  )
}

function PropShape({ p }: { p: Prop }) {
  const c = PALETTE.interior
  const o = PALETTE.outline
  const b = p.box
  const { x, y, w, h } = b
  const S = (fill: string) => RB(inset(b, STROKE / 2), fill, RADIUS, o, STROKE)
  switch (p.kind) {
    case 'desk':
      return S(c.desk)
    case 'monitor':
      return (
        <g>
          {S(c.screen)}
          {R(x + 4, y + 4, w - 8, h - 8, c.screenGlow, SLOT_RADIUS)}
        </g>
      )
    case 'moodBoard':
      return (
        <g>
          {S(c.board)}
          {R(x + 6, y + 6, 14, 10, c.note, 1)}
          {R(x + 28, y + 6, 14, 10, c.noteAlt, 1)}
          {R(x + 14, y + 20, 18, 8, PALETTE.cardFill, 1)}
        </g>
      )
    case 'sketchRack':
      return (
        <g>
          {S(c.rack)}
          {[0, 1, 2].map((i) => R(x + 6 + i * 14, y + 5, 10, h - 10, PALETTE.cardFill, SLOT_RADIUS, undefined, undefined, i))}
        </g>
      )
    case 'drafting':
      return (
        <g>
          {L(x + 8, y + 22, x + 8, y + h - 1, o, STROKE)}
          {L(x + w - 10, y + 22, x + w - 10, y + h - 1, o, STROKE)}
          {G(`${x + 10},${y + 12} ${x + w - 1},${y + 12} ${x + w - 7},${y + 22} ${x + 1},${y + 22}`, c.desk, o, STROKE)}
          {L(x + 8, y + 12, x + 8, y + 4, o, STROKE)}
          {G(`${x + 3},${y + 4} ${x + 13},${y + 4} ${x + 10},${y + 1} ${x + 6},${y + 1}`, PALETTE.homeRoom.lampShade, o, STROKE)}
        </g>
      )
    case 'camera': {
      const bodyH = Math.round(h * 0.4)
      const bodyW = Math.round(w * 0.7)
      return (
        <g>
          {L(x + w * 0.4, y + bodyH, x + 3, y + h - 1, o, STROKE)}
          {L(x + w * 0.4, y + bodyH, x + w - 3, y + h - 1, o, STROKE)}
          {RB({ x: x + 1, y: y + 1, w: bodyW, h: bodyH }, c.camera, RADIUS, o, STROKE)}
          {G(`${x + bodyW + 1},${y + bodyH * 0.3} ${x + w - 1},${y + 1} ${x + w - 1},${y + bodyH} ${x + bodyW + 1},${y + bodyH * 0.7}`, c.camera, o, STROKE)}
        </g>
      )
    }
    case 'clapper':
      return (
        <g>
          {R(x + 1, y + 8, w - 2, h - 9, c.clapper, RADIUS, o, STROKE)}
          {R(x + 1, y + 1, w - 2, 7, c.clapperTop, 1, o, STROKE)}
        </g>
      )
    case 'tapeRack':
      return (
        <g>
          {S(c.rack)}
          {[0, 1, 2, 3].map((i) => R(x + 4 + i * 13, y + 5, 10, h - 10, PALETTE.tape, SLOT_RADIUS, PALETTE.tapeEdge, 1, i))}
        </g>
      )
    case 'reelRack':
      return (
        <g>
          {S(c.rack)}
          {[0, 1, 2].map((i) => (
            <g key={i}>
              {C(x + 11 + i * 17, y + h / 2, 7, PALETTE.reel, PALETTE.reelEdge, 1)}
              {C(x + 11 + i * 17, y + h / 2, 2, PALETTE.cardFill)}
            </g>
          ))}
        </g>
      )
  }
}

/**
 * The agency (a studio: drafting table, mood board, sketch rack, camera, monitors) and the production company (an
 * editing bay: console, timeline monitors, tape and reel racks, camera rig, clapper). Floor band first, then the props.
 * Decoration only: no state, no events.
 */
export function TownInteriors() {
  return (
    <g aria-hidden="true" pointerEvents="none">
      {IDS.map((id) => (
        <g key={id}>
          <FloorBand id={id} />
          {INTERIOR_PROPS[id].map((p, i) => <PropShape key={i} p={p} />)}
        </g>
      ))}
    </g>
  )
}
