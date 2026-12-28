// The Kiro character art as a pure function of its props (R15.8): no hooks, timers, randomness, clock reads,
// CSS classes or CSS animation. The same props give the same markup, so media/ (Remotion) can draw any frame.
// Brand rules (.kiro/steering/brand.md): the body is the traced ghost, white with black eyes; personality comes
// from props, eyes and small poses only. No mouth, no cheeks.
import type { KiroState } from '../catalog'
import type { HabitId, Persona } from '../persona'
import { eyeShape, habitPose, NEUTRAL_HABIT_POSE, NEUTRAL_PROP_POSE } from './kiroExpressions'
import { GHOST_ANCHORS, GHOST_BODY, GHOST_OUTLINE } from './kiroGhost'
import { PROP_REGISTRY, type PropDef } from './kiroProps'

interface Props {
  persona: Persona
  state: KiroState
  blinking?: boolean
  habit?: HabitId
  /** Progress of the habit, 0..1. */
  habitT?: number
  selected?: boolean
}

const num = (x: number) => Math.round(x * 100) / 100

export function KiroFigure({ persona, state, blinking = false, habit, habitT, selected = false }: Props) {
  const pose = habit !== undefined && habitT !== undefined ? habitPose(habit, habitT) : NEUTRAL_HABIT_POSE
  const { shape, eyes } = eyeShape(state, blinking)
  const defs = persona.props.map((id) => PROP_REGISTRY[id])

  const place = (def: PropDef) => {
    const [ax, ay] = GHOST_ANCHORS[def.anchor]
    const p = pose.props[def.id] ?? NEUTRAL_PROP_POSE
    return (
      <g key={def.id} transform={`translate(${num(ax + def.offset[0] + p.dx)} ${num(ay + def.offset[1] + p.dy)})`}>
        {def.draw(persona.accent, p)}
      </g>
    )
  }

  return (
    <g data-eyes={shape} data-habit={habit}>
      <ellipse cx="0" cy="2" rx="28" ry="6" fill="#00000022" />
      {defs.filter((d) => d.layer === 'back').map(place)}
      <path d={GHOST_BODY} fill="#ffffff" />
      <path
        d={GHOST_OUTLINE}
        fill="none"
        stroke={selected ? '#4c1d95' : '#1f2937'}
        strokeWidth={selected ? 4 : 2}
        strokeLinejoin="round"
      />
      <g transform={pose.eyeDx || pose.eyeDy ? `translate(${pose.eyeDx} ${pose.eyeDy})` : undefined}>
        {eyes.map((e, i) =>
          e.kind === 'ellipse' ? (
            <ellipse key={i} cx={num(e.cx)} cy={num(e.cy)} rx={num(e.rx)} ry={num(e.ry)} fill="#000000" />
          ) : (
            <path key={i} d={e.d} fill="none" stroke="#000000" strokeWidth={e.width} strokeLinecap="round" />
          ),
        )}
      </g>
      {defs.filter((d) => d.layer === 'front').map(place)}
    </g>
  )
}
