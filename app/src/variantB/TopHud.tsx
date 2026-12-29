import { useNow } from '../useNow'
import { Icon } from './icons'
import { deriveIndicators, type IndicatorInput } from './indicators'

/** The top bar: game-style indicator chips (R3.1). Each chip is an icon, a caption and a value. */
export function TopHud({ hud }: { hud: Omit<IndicatorInput, 'now'> }) {
  const now = useNow(1000)
  const chips = deriveIndicators({ ...hud, now })
  return (
    <header className="city-hud" aria-label="City status bar">
      <div className="city-title">
        <h1>Kiro Broadcast Studio</h1>
        <p>Meet the Kiros who keep the broadcast on air.</p>
      </div>
      <ul className="city-chips">
        {chips.map((c) => (
          <li key={c.id} className="city-chip" data-chip={c.id} data-tone={c.tone}>
            {/* The clock changes every minute; only the others are live regions. */}
            <span className="city-chip-icon"><Icon id={c.icon} size={22} /></span>
            <span className="city-chip-text" role={c.id === 'clock' ? undefined : 'status'} aria-label={c.aria}>
              <span className="city-chip-label">{c.label}</span>
              <span className="city-chip-value">{c.value}</span>
            </span>
            <span className="city-lamp" aria-hidden="true" />
          </li>
        ))}
      </ul>
    </header>
  )
}
