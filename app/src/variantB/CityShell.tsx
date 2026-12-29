import { InfoSheet } from '../components/InfoSheet'
import { OnAir } from '../components/OnAir'
import { OnAirDock } from '../components/OnAirDock'
import { Town } from '../components/Town'
import { BuildMenu } from './BuildMenu'
import { TopHud } from './TopHud'
import { themeVars } from './theme'
import type { CityProps } from './types'
import './city.css'

/** Variant B entry (lazy chunk). City-sim chrome around the existing town, dock and sheet. Same data and handlers as A. */
export default function CityShell(p: CityProps) {
  return (
    <div className="city" style={themeVars()} data-variant="b">
      <TopHud hud={p.hud} />
      <main className="city-body">
        {p.status === 'loading' && <p role="status" className="city-note">Waking up the studio...</p>}
        {p.status === 'error' && (
          <div role="alert" className="city-note city-error">
            Could not reach the studio. {p.error}{' '}
            <button type="button" className="city-link" onClick={p.retry}>Try again</button>
          </div>
        )}
        <section className="city-status" data-status-strip aria-label="Station status">
          <p className="city-status-main" aria-live="polite">{p.lines[0]}</p>
          <p>{p.lines[1]}</p>
          <p>{p.lines[2]}</p>
          <button type="button" className="city-link city-watch" onClick={p.onWatch}>Watch</button>
        </section>
        <div className="city-grid">
          <section className="city-world" aria-label="Town">
            {p.openBuilding && (
              <button type="button" data-back-to-town className="city-back" onClick={p.onBack}>Back to town</button>
            )}
            <div
              ref={p.panRef}
              onScroll={p.onPanScroll}
              data-town-pan
              tabIndex={0}
              aria-label="Town map. Scroll sideways to see the rest of the town."
              className={`city-pan ${p.openBuilding ? 'overflow-x-hidden' : 'overflow-x-auto'}`}
            >
              <Town {...p.town} />
            </div>
          </section>
          <div className="city-dock">
            <OnAirDock>
              <OnAir {...p.onAir} />
            </OnAirDock>
          </div>
        </div>
        <BuildMenu actions={p.actions} />
        <InfoSheet {...p.sheet} />
        <div className="city-footer">{p.footer}</div>
      </main>
    </div>
  )
}
