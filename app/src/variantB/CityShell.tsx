import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { InfoSheet } from '../components/InfoSheet'
import { OnAir } from '../components/OnAir'
import { OnAirDock } from '../components/OnAirDock'
import { BuildMenu } from './BuildMenu'
import { NewsTicker } from './NewsTicker'
import { SelectionCard } from './SelectionCard'
import { TopHud } from './TopHud'
import type { HomeId } from './city/CityBuildings'
import { CityCutaway } from './city/CityCutaway'
import { CityMap } from './city/CityMap'
import { ZoomPan } from './ZoomPan'
import { tickerItems } from './ticker'
import { selectionSummary } from './tooltip'
import { themeVars } from './theme'
import type { CutawayId } from './city/rooms'
import type { CityProps } from './types'
import './city.css'

/** Variant B entry (lazy chunk). City-sim chrome around the city map (its own room cutaway when a building is open), dock and sheet. Same data and handlers as A. */
export default function CityShell(p: CityProps) {
  const [hidden, setHidden] = useState<string | null>(null)
  // The home whose living room is open. B keeps it here, A's App never sees it, so A is unchanged.
  // 開いている家。Bだけが持ち、AのAppは知らない(Aは変更しない)。
  const [openHome, setOpenHome] = useState<HomeId | null>(null)
  const open: CutawayId | null = p.openBuilding ?? openHome
  // A building opened by A takes over: forget the home so Back and Escape close the building, not a hidden home.
  useEffect(() => { if (p.openBuilding) setOpenHome(null) }, [p.openBuilding])
  const worldRef = useRef<HTMLElement>(null)
  const prevOpen = useRef<CutawayId | null>(open)
  const mapScroll = useRef(0)
  const onOpenHome = useCallback((id: HomeId) => {
    mapScroll.current = p.panRef.current?.scrollLeft ?? 0
    setOpenHome(id)
  }, [p.panRef])
  const onBack = () => (openHome ? setOpenHome(null) : p.onBack())
  // The map unmounts while a cutaway is open, which drops focus. Move it to Back on open and to the building on close.
  useEffect(() => {
    const prev = prevOpen.current
    prevOpen.current = open
    const root = worldRef.current
    if (!root || prev === open) return
    if (open) root.querySelector<HTMLElement>('[data-back-to-town]')?.focus()
    else if (prev) root.querySelector<HTMLElement>(`[data-building="${prev}"]`)?.focus()
  }, [open])
  // A home cutaway is narrower than the map: centre it, and bring the map scroll back on close (A does this for the other buildings).
  // 家の断面は地図より狭い。開くと中央に、閉じると地図の位置に戻す。
  useLayoutEffect(() => {
    const pan = p.panRef.current
    if (!pan || p.openBuilding) return
    pan.scrollLeft = openHome ? Math.max(0, (pan.scrollWidth - pan.clientWidth) / 2) : mapScroll.current
  }, [openHome, p.openBuilding, p.panRef])
  // Escape closes the living room, as it closes the other cutaways (the sheet owns Escape while it is open).
  useEffect(() => {
    if (!openHome) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('[data-sheet]')) setOpenHome(null)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [openHome])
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
            {open && (
              <button type="button" data-back-to-town className="city-back" onClick={onBack}>Back to town</button>
            )}
            <ZoomPan panRef={p.panRef} onPanScroll={p.onPanScroll} openBuilding={open} station={p.town.station}>
              {open ? <CityCutaway {...p.town} openBuilding={open} /> : <CityMap {...p.town} openHome={openHome} onOpenHome={onOpenHome} />}
            </ZoomPan>
            <SelectionCard tip={hidden === p.town.selected ? null : selectionSummary(p.town.selected, p.town.station)} onClear={() => setHidden(p.town.selected)} />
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
