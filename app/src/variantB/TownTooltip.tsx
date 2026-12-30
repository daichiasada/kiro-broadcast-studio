import { useEffect, useRef, useState, type RefObject } from 'react'
import type { StationState } from '../state/kiroMachine'
import { tipFor, type Tip } from './tooltip'

const TIP_ID = 'city-tip'
const TOUCH_MS = 4000

interface Shown { key: string; tip: Tip; x: number; y: number; below: boolean }

/**
 * Hover, focus and tap cards for Kiros and buildings of the town. Event delegation on the pane, so the town itself stays
 * unchanged. The card is a role=tooltip that the hovered element points to with aria-describedby; Escape dismisses it.
 */
export function TownTooltip({ paneRef, stageRef, station, openBuilding }: { paneRef: RefObject<HTMLDivElement | null>; stageRef: RefObject<HTMLDivElement | null>; station: StationState; openBuilding: string | null }) {
  const [shown, setShown] = useState<Shown | null>(null)
  const stationRef = useRef(station)
  const openRef = useRef(openBuilding)
  useEffect(() => { stationRef.current = station; openRef.current = openBuilding })
  useEffect(() => { if (openBuilding) setShown(null) }, [openBuilding])

  useEffect(() => {
    const pane = paneRef.current
    const stage = stageRef.current
    if (!pane || !stage) return
    let current: Element | null = null
    let timer = 0
    let touch = false
    let dismissed: Element | null = null
    let tapShown = false
    const clear = () => {
      tapShown = false
      window.clearTimeout(timer)
      current?.removeAttribute('aria-describedby')
      current = null
      setShown(null)
    }
    const targetOf = (t: EventTarget | null) => {
      const el = t instanceof Element ? t : null
      const k = el?.closest('[data-kiro],[data-kiro-hit]')
      if (k) return { el: k, kiro: k.getAttribute('data-kiro') ?? k.getAttribute('data-kiro-hit') }
      const b = el?.closest('[data-building]')
      return b ? { el: b, building: b.getAttribute('data-building') } : null
    }
    const show = (t: ReturnType<typeof targetOf>) => {
      if (!t) return
      if ('building' in t && t.building === openRef.current) return
      const tip = tipFor(t, stationRef.current)
      if (!tip || t.el === dismissed) return
      if (current && current !== t.el) current.removeAttribute('aria-describedby')
      current = t.el
      t.el.setAttribute('aria-describedby', TIP_ID)
      const r = t.el.getBoundingClientRect()
      const s = stage.getBoundingClientRect()
      const below = r.top - s.top < 120
      setShown({ key: `${'kiro' in t ? t.kiro : t.building}`, tip, x: Math.min(Math.max(r.left + r.width / 2 - s.left, 110), Math.max(110, s.width - 110)), y: (below ? r.bottom : r.top) - s.top, below })
    }
    const onOver = (e: PointerEvent) => { touch = e.pointerType === 'touch'; if (!touch) show(targetOf(e.target)) }
    const onOut = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      const to = targetOf(e.relatedTarget)
      if (!to || to.el !== dismissed) dismissed = null
      if (!to || to.el !== current) { if (!(current && current === document.activeElement && current.matches(':focus-visible'))) clear() }
    }
    const onFocus = (e: FocusEvent) => { const t = targetOf(e.target); if (t && (e.target as Element).matches(':focus-visible')) show(t) }
    // A card opened by a tap closes on its own timer; a card opened by keyboard focus closes when focus leaves, also on touch devices.
    const onBlur = () => { if (tapShown) return; dismissed = null; clear() }
    const onDown = (e: PointerEvent) => {
      touch = e.pointerType === 'touch'
      if (current && !current.contains(e.target as Node)) clear()
    }
    const onTap = (e: MouseEvent) => {
      if (!touch) return
      const t = targetOf(e.target)
      show(t)
      tapShown = true
      window.clearTimeout(timer)
      timer = window.setTimeout(clear, TOUCH_MS)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && current) { e.stopPropagation(); dismissed = current; clear() }
    }
    pane.addEventListener('pointerover', onOver)
    pane.addEventListener('pointerout', onOut)
    pane.addEventListener('focusin', onFocus)
    pane.addEventListener('focusout', onBlur)
    pane.addEventListener('scroll', clear)
    pane.addEventListener('click', onTap)
    document.addEventListener('pointerdown', onDown)
    window.addEventListener('keydown', onKey, true)
    return () => {
      pane.removeEventListener('pointerover', onOver)
      pane.removeEventListener('pointerout', onOut)
      pane.removeEventListener('focusin', onFocus)
      pane.removeEventListener('focusout', onBlur)
      pane.removeEventListener('scroll', clear)
      pane.removeEventListener('click', onTap)
      document.removeEventListener('pointerdown', onDown)
      window.removeEventListener('keydown', onKey, true)
      clear()
    }
  }, [paneRef, stageRef])

  if (!shown) return null
  return (
    <div id={TIP_ID} role="tooltip" className="city-tip" data-below={shown.below || undefined} style={{ left: shown.x, top: shown.y }}>
      <strong>{shown.tip.title}</strong>
      {shown.tip.lines.map((l) => <span key={l}>{l}</span>)}
    </div>
  )
}
