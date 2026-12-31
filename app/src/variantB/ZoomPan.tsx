import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject, type UIEvent } from 'react'
import { MIN_TOWN_PX, type Box } from '../town/layout'
import type { CutawayId } from './city/rooms'
import { CITY_VIEW, ENTITIES } from './city/grid'
import type { StationState } from '../state/kiroMachine'
import { useReducedMotion } from '../useReducedMotion'
import { Minimap } from './Minimap'
import { TownTooltip } from './TownTooltip'
import { anchorScroll, clampZoom, pinchZoom, recentre, stepZoom, viewRect, wheelZoom, ZOOM_MAX, ZOOM_MIN, type Metrics } from './viewport'

interface Props {
  panRef: RefObject<HTMLDivElement | null>
  onPanScroll: (e: UIEvent<HTMLDivElement>) => void
  openBuilding: CutawayId | null
  station: StationState
  children: ReactNode
}

const DRAG_PX = 5

const metricsOf = (pan: HTMLElement): Metrics => ({ scrollLeft: pan.scrollLeft, scrollTop: pan.scrollTop, clientWidth: pan.clientWidth, clientHeight: pan.clientHeight, scrollWidth: pan.scrollWidth, scrollHeight: pan.scrollHeight })
const sameBox = (a: Box, b: Box) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.w - b.w) + Math.abs(a.h - b.h) < 0.5

/**
 * Zoom and pan around the city map (R3.3). The map is not changed: a wrapper is made wider (zoom x the pane) and the pane scrolls.
 * Ctrl + wheel, trackpad pinch, two-finger pinch, + / - / 0 keys and the buttons zoom; dragging and arrow keys pan.
 * While a cutaway is open the zoom is 1, so the cutaway keeps the layout App computes for it.
 */
export function ZoomPan({ panRef, onPanScroll, openBuilding, station, children }: Props) {
  const reduced = useReducedMotion()
  const stageRef = useRef<HTMLDivElement>(null)
  const [zoom, setZoomState] = useState(1)
  const zoomRef = useRef(1)
  const baseH = useRef(0)
  const anchor = useRef<{ fx: number; fy: number; px: number; py: number } | null>(null)
  const recenterStation = useRef(false)
  const [view, setView] = useState<Box>(CITY_VIEW)
  const shownZoom = openBuilding ? 1 : zoom
  const zoomed = shownZoom > 1

  const updateView = useCallback(() => {
    const pan = panRef.current
    if (!pan) return
    const next = viewRect(metricsOf(pan), CITY_VIEW)
    setView((cur) => (sameBox(cur, next) ? cur : next))
  }, [panRef])

  const setZoom = useCallback((target: number, focal?: { x: number; y: number }) => {
    const pan = panRef.current
    const next = clampZoom(target)
    if (!pan || next === zoomRef.current) return
    if (zoomRef.current === 1) baseH.current = pan.clientHeight
    const px = focal?.x ?? pan.clientWidth / 2
    const py = focal?.y ?? pan.clientHeight / 2
    anchor.current = { fx: (pan.scrollLeft + px) / Math.max(1, pan.scrollWidth), fy: (pan.scrollTop + py) / Math.max(1, pan.scrollHeight), px, py }
    zoomRef.current = next
    setZoomState(next)
  }, [panRef])

  const reset = useCallback(() => {
    const pan = panRef.current
    if (zoomRef.current === 1 || !pan) return
    recenterStation.current = true
    zoomRef.current = 1
    setZoomState(1)
  }, [panRef])

  // A cutaway shows the town at zoom 1; closing it starts from there too.
  useEffect(() => {
    if (openBuilding && zoomRef.current !== 1) { zoomRef.current = 1; setZoomState(1) }
  }, [openBuilding])

  useLayoutEffect(() => {
    const pan = panRef.current
    if (!pan) return
    if (recenterStation.current) {
      recenterStation.current = false
      const mid = (ENTITIES.station.base.x - CITY_VIEW.x) / CITY_VIEW.w
      pan.scrollLeft = Math.max(0, mid * pan.scrollWidth - pan.clientWidth / 2)
      pan.scrollTop = 0
    } else if (anchor.current) {
      const a = anchor.current
      pan.scrollLeft = anchorScroll(a.fx, a.px, pan.scrollWidth, pan.clientWidth)
      pan.scrollTop = anchorScroll(a.fy, a.py, pan.scrollHeight, pan.clientHeight)
    }
    anchor.current = null
    updateView()
  }, [zoom, panRef, updateView])

  // On a phone the map is wider than the pane (it keeps its smallest legible width). Start on the station, not on the empty land edge.
  useLayoutEffect(() => {
    const pan = panRef.current
    if (!pan || pan.scrollLeft > 0 || pan.scrollWidth <= pan.clientWidth) return
    const mid = (ENTITIES.station.base.x + 30 - CITY_VIEW.x) / CITY_VIEW.w
    pan.scrollLeft = Math.max(0, mid * pan.scrollWidth - pan.clientWidth / 2)
    updateView()
  }, [panRef, updateView])

  useEffect(() => {
    const pan = panRef.current
    if (!pan) return
    updateView()
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(updateView)
    ro?.observe(pan)
    const onWheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey) || openBuilding) return
      e.preventDefault()
      const r = pan.getBoundingClientRect()
      setZoom(wheelZoom(zoomRef.current, e.deltaY), { x: e.clientX - r.left, y: e.clientY - r.top })
    }
    pan.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      ro?.disconnect()
      pan.removeEventListener('wheel', onWheel)
    }
  }, [panRef, openBuilding, setZoom, updateView])

  // Mouse drag pans. Touch pans natively; two touch pointers pinch.
  const drag = useRef<{ x: number; y: number; sl: number; st: number; active: boolean } | null>(null)
  const touches = useRef(new Map<number, { x: number; y: number }>())
  const pinch = useRef<{ dist: number; zoom: number } | null>(null)
  const suppressClick = useRef(false)
  const dist = () => {
    const [a, b] = [...touches.current.values()]
    return Math.hypot(a.x - b.x, a.y - b.y)
  }
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const pan = e.currentTarget
    if (e.pointerType === 'mouse') {
      if (e.button !== 0 || openBuilding) return
      drag.current = { x: e.clientX, y: e.clientY, sl: pan.scrollLeft, st: pan.scrollTop, active: false }
    } else if (!openBuilding) {
      touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (touches.current.size === 2) pinch.current = { dist: dist(), zoom: zoomRef.current }
    }
  }
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const pan = e.currentTarget
    const d = drag.current
    if (d && e.pointerType === 'mouse') {
      if (!(e.buttons & 1)) { drag.current = null; return }
      const dx = e.clientX - d.x
      const dy = e.clientY - d.y
      if (!d.active) {
        if (Math.hypot(dx, dy) < DRAG_PX || (pan.scrollWidth <= pan.clientWidth && pan.scrollHeight <= pan.clientHeight)) return
        d.active = true
        pan.setPointerCapture?.(e.pointerId)
        pan.setAttribute('data-drag', '')
      }
      pan.scrollLeft = d.sl - dx
      pan.scrollTop = d.st - dy
      return
    }
    if (touches.current.has(e.pointerId)) {
      touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (pinch.current && touches.current.size === 2) {
        const [a, b] = [...touches.current.values()]
        const r = pan.getBoundingClientRect()
        setZoom(pinchZoom(pinch.current.zoom, pinch.current.dist, dist()), { x: (a.x + b.x) / 2 - r.left, y: (a.y + b.y) / 2 - r.top })
      }
    }
  }
  const onPointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.active) {
      suppressClick.current = true
      window.setTimeout(() => { suppressClick.current = false }, 0)
    }
    drag.current = null
    e.currentTarget.removeAttribute('data-drag')
    touches.current.delete(e.pointerId)
    if (touches.current.size < 2) pinch.current = null
  }
  const onClickCapture = (e: React.MouseEvent) => {
    if (suppressClick.current) { e.stopPropagation(); e.preventDefault(); suppressClick.current = false }
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey || openBuilding) return
    const t = e.target
    if (t instanceof HTMLElement && /^(input|textarea|select)$/i.test(t.tagName)) return
    if (e.key === '+' || e.key === '=') setZoom(stepZoom(zoomRef.current, 1))
    else if (e.key === '-' || e.key === '_') setZoom(stepZoom(zoomRef.current, -1))
    else if (e.key === '0') reset()
    else return
    e.preventDefault()
  }

  const scrollTo = (left: number, top: number, smooth: boolean) => panRef.current?.scrollTo({ left, top, behavior: smooth && !reduced ? 'smooth' : 'auto' })
  const onGo = (nx: number, ny: number, smooth: boolean) => {
    const pan = panRef.current
    if (!pan) return
    const r = recentre(nx, ny, metricsOf(pan))
    scrollTo(r.left, r.top, smooth)
  }
  const onNudge = (dx: number, dy: number) => {
    const pan = panRef.current
    if (!pan) return
    const m = metricsOf(pan)
    onGo(((m.scrollLeft + m.clientWidth / 2) / m.scrollWidth) + dx, ((m.scrollTop + m.clientHeight / 2) / m.scrollHeight) + dy, false)
  }

  const pct = `${Math.round(shownZoom * 100)}%`
  return (
    <div ref={stageRef} className="city-stage" onKeyDown={onKeyDown}>
      {/* Controls come first in the DOM so the tab order matches the phone layout, where they sit above the map. */}
      {!openBuilding && (
        <>
          <div className="city-zoombar" role="group" aria-label="Map zoom">
            <button type="button" aria-label="Zoom in" title="Zoom in (+)" disabled={shownZoom >= ZOOM_MAX} onClick={() => setZoom(stepZoom(zoomRef.current, 1))}>+</button>
            <output aria-label="Zoom level" className="city-zoom-level">{pct}</output>
            <button type="button" aria-label="Zoom out" title="Zoom out (-)" disabled={shownZoom <= ZOOM_MIN} onClick={() => setZoom(stepZoom(zoomRef.current, -1))}>{'\u2212'}</button>
            <button type="button" aria-label="Reset view" title="Reset view (0)" disabled={shownZoom === 1} onClick={reset}>Reset</button>
          </div>
          {(view.w < CITY_VIEW.w - 1 || view.h < CITY_VIEW.h - 1) && <Minimap view={view} onGo={onGo} onNudge={onNudge} />}
        </>
      )}
      <div
        ref={panRef}
        onScroll={(e) => { onPanScroll(e); updateView() }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onClickCapture={onClickCapture}
        data-town-pan
        data-zoom={shownZoom}
        tabIndex={0}
        aria-label="Town map. Scroll sideways to see the rest of the town. Plus and minus keys zoom, 0 resets."
        className={`city-pan ${openBuilding ? 'overflow-x-hidden' : 'overflow-x-auto'}`}
        style={zoomed ? { overflow: 'auto', height: baseH.current || undefined } : undefined}
      >
        <div className="city-zoom" style={zoomed ? { width: `${shownZoom * 100}%`, minWidth: MIN_TOWN_PX * shownZoom } : undefined}>
          {children}
        </div>
      </div>
      <TownTooltip paneRef={panRef} stageRef={stageRef} station={station} openBuilding={openBuilding} />
    </div>
  )
}
