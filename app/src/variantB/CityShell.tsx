import { useEffect, useRef, useState } from 'react'
import { InfoSheet } from '../components/InfoSheet'
import { OnAir } from '../components/OnAir'
import { OnAirDock } from '../components/OnAirDock'
import { ActivityPanel } from '../components/ActivityPanel'
import { BuildMenu } from './BuildMenu'
import { NewsTicker } from './NewsTicker'
import { SelectionCard } from './SelectionCard'
import { TopHud } from './TopHud'
import { CityCutaway } from './city/CityCutaway'
import { CityMap } from './city/CityMap'
import { ZoomPan } from './ZoomPan'
import { tickerItems } from './ticker'
import { selectionSummary } from './tooltip'
import { themeVars } from './theme'
import type { CityProps } from './types'
import './city.css'

/** Variant B entry (lazy chunk). City-sim chrome around the city map (its own room cutaway when a building is open), dock and sheet. Same data and handlers as A. */
export default function CityShell(p: CityProps) {
  const [hidden, setHidden] = useState<string | null>(null)
  const worldRef = useRef<HTMLElement>(null)
  const prevOpen = useRef(p.openBuilding)
  // The map unmounts while a cutaway is open, which drops focus. Move it to Back on open and to the building on close.
  useEffect(() => {
    const prev = prevOpen.current
    prevOpen.current = p.openBuilding
    const root = worldRef.current
    if (!root || prev === p.openBuilding) return
    if (p.openBuilding) root.querySelector<HTMLElement>('[data-back-to-town]')?.focus()
    else if (prev) root.querySelector<HTMLElement>(`[data-building="${prev}"]`)?.focus()
  }, [p.openBuilding])
  const log = p.sheet.station.log
  const events = p.sheet.health?.events ?? []
  const items = tickerItems({ lines: p.lines, log, health: events })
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
        <NewsTicker items={items} />
        <div className="city-grid">
          <section className="city-world" aria-label="Town" ref={worldRef}>
            {p.openBuilding && (
              <button type="button" data-back-to-town className="city-back" onClick={p.onBack}>Back to town</button>
            )}
            <ZoomPan panRef={p.panRef} onPanScroll={p.onPanScroll} openBuilding={p.openBuilding} station={p.town.station}>
              {p.openBuilding ? <CityCutaway {...p.town} openBuilding={p.openBuilding} /> : <CityMap {...p.town} />}
            </ZoomPan>
            <SelectionCard tip={hidden === p.town.selected ? null : selectionSummary(p.town.selected, p.town.station)} onClear={() => setHidden(p.town.selected)} />
          </section>
          <div className="city-dock">
            <OnAirDock>
              <OnAir {...p.onAir} />
              <ActivityPanel />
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
