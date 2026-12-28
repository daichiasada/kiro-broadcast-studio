import type { KiroState } from '../catalog'

interface Props {
  name: string
  color: string
  state: KiroState
  selected?: boolean
  onClick?: () => void
}

/**
 * Placeholder ghost-style character. Everything visual lives in this component,
 * so final artwork can replace its body without touching the rest of the app.
 * Drawn around (0,0) = feet center, about 90 units tall.
 */
export function KiroCharacter({ name, color, state, selected, onClick }: Props) {
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={`${name}, ${state}`}
      className={`kiro kiro-${state}`}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onClick?.()
        }
      }}
    >
      <ellipse cx="0" cy="2" rx="28" ry="6" fill="#00000022" />
      <g className="kiro-body">
        <path
          d="M-32 0 V-48 C-32 -78 -16 -90 0 -90 C16 -90 32 -78 32 -48 V0 L21 -10 L10 0 L0 -10 L-10 0 L-21 -10 Z"
          fill={color}
          stroke={selected ? '#4c1d95' : '#00000040'}
          strokeWidth={selected ? 4 : 2}
        />
        {state === 'happy' ? (
          <>
            <path d="M-18 -50 Q-12 -60 -6 -50" stroke="#222" strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M6 -50 Q12 -60 18 -50" stroke="#222" strokeWidth="3" fill="none" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="-12" cy="-52" r="6" fill="#fff" />
            <circle cx="12" cy="-52" r="6" fill="#fff" />
            <circle cx="-12" cy="-52" r="3" fill="#222" />
            <circle cx="12" cy="-52" r="3" fill="#222" />
          </>
        )}
        {state === 'alert' ? (
          <ellipse cx="0" cy="-36" rx="5" ry="6" fill="#222" />
        ) : (
          <path d="M-7 -38 Q0 -31 7 -38" stroke="#222" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        )}
        <ellipse cx="-22" cy="-42" rx="5" ry="3" fill="#ff8fb1" opacity="0.7" />
        <ellipse cx="22" cy="-42" rx="5" ry="3" fill="#ff8fb1" opacity="0.7" />
      </g>
      {state === 'alert' && (
        <text x="46" y="-62" textAnchor="middle" fontSize="26" fontWeight="700" fill="#e11d48">!</text>
      )}
      {state === 'happy' && (
        <text x="46" y="-62" textAnchor="middle" fontSize="20" fill="#f59e0b">★</text>
      )}
      {state === 'work' && (
        <text x="46" y="-62" textAnchor="middle" fontSize="20" className="kiro-gear">⚙</text>
      )}
    </g>
  )
}
