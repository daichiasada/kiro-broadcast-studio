import type { KiroState } from '../catalog'
import type { HabitId, Persona } from '../persona'
import { KiroFigure } from './KiroFigure'

interface Props {
  name: string
  slug: string
  persona: Persona
  state: KiroState
  blinking?: boolean
  habit?: HabitId
  habitT?: number
  selected?: boolean
  onClick?: () => void
}

/**
 * A Kiro in the station: the button wrapper, the motion group and the state badges.
 * The art itself is the pure `KiroFigure`. Drawn around (0,0) = feet center, about 90 units tall.
 */
export function KiroCharacter({ name, slug, persona, state, blinking, habit, habitT, selected, onClick }: Props) {
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={`${name}, ${state}`}
      data-kiro={slug}
      className={`kiro kiro-${state}`}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onClick?.()
        }
      }}
    >
      <g className="kiro-body">
        <KiroFigure persona={persona} state={state} blinking={blinking} habit={habit} habitT={habitT} selected={selected} />
      </g>
      {state === 'alert' && (
        <text x="46" y="-62" textAnchor="middle" fontSize="30" fontWeight="700" fill="#e11d48">!</text>
      )}
      {state === 'happy' && (
        <text x="46" y="-62" textAnchor="middle" fontSize="30" fill="#f59e0b">★</text>
      )}
      {state === 'work' && (
        <text x="46" y="-62" textAnchor="middle" fontSize="30" className="kiro-gear">⚙</text>
      )}
    </g>
  )
}
