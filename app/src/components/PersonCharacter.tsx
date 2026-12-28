import type { PersonState } from '../catalog'

interface Props {
  name: string
  color: string
  state: PersonState
  selected?: boolean
  onClick?: () => void
}

/** Simple human figure, drawn around (0,0) = feet center, about 90 units tall. Placeholder art. */
export function PersonCharacter({ name, color, state, selected, onClick }: Props) {
  const anim = state === 'upset' ? 'kiro-alert' : state === 'work' ? 'kiro-work' : state === 'happy' ? 'kiro-move' : 'kiro-idle'
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={`${name}, ${state}`}
      className={`kiro ${anim}`}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onClick?.()
        }
      }}
    >
      <ellipse cx="0" cy="2" rx="24" ry="5" fill="#00000022" />
      <g className="kiro-body">
        <rect x="-18" y="-52" width="36" height="52" rx="14" fill={color} stroke={selected ? '#4c1d95' : '#00000040'} strokeWidth={selected ? 4 : 2} />
        <circle cx="0" cy="-68" r="17" fill="#ffe0c2" stroke={selected ? '#4c1d95' : '#00000040'} strokeWidth={selected ? 4 : 2} />
        <path d="M-17 -72 Q0 -94 17 -72 Q0 -80 -17 -72 Z" fill="#5b3a29" />
        <circle cx="-6" cy="-68" r="2.2" fill="#222" />
        <circle cx="6" cy="-68" r="2.2" fill="#222" />
        {state === 'upset' ? (
          <path d="M-5 -58 Q0 -63 5 -58" stroke="#222" strokeWidth="2" fill="none" strokeLinecap="round" />
        ) : (
          <path d="M-5 -62 Q0 -56 5 -62" stroke="#222" strokeWidth="2" fill="none" strokeLinecap="round" />
        )}
      </g>
      {state === 'upset' && <text x="38" y="-58" textAnchor="middle" fontSize="22" fontWeight="700" fill="#e11d48">?!</text>}
      {state === 'happy' && <text x="38" y="-58" textAnchor="middle" fontSize="20" fill="#f59e0b">★</text>}
      {state === 'work' && <text x="38" y="-58" textAnchor="middle" fontSize="18" className="kiro-gear">⚙</text>}
    </g>
  )
}
