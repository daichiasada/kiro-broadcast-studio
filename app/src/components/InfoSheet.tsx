import { useEffect, useRef, useState, type ComponentProps } from 'react'
import { AgencyCard } from './AgencyCard'
import { InfoPanel, type HealthInfo } from './InfoPanel'
import type { FactoryInfo } from '../factory'
import { ProductionCard } from './ProductionCard'
import { StationCard } from './StationCard'

type Agency = ComponentProps<typeof AgencyCard>
type Production = ComponentProps<typeof ProductionCard>
type Station = ComponentProps<typeof StationCard>

interface Props {
  /** The selection id: a Kiro slug, `svc:<id>` or `bld:<id>`. */
  selected: string | null
  onClose: () => void
  agency: Agency
  production: Production
  station: Station
  health?: HealthInfo
  factory?: FactoryInfo
}

const WIDE = '(min-width: 1024px)'

/** True while the viewport is 1024 px wide or more (side panel). Narrower: bottom sheet. */
function useWide(): boolean {
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches)
  useEffect(() => {
    const mq = window.matchMedia(WIDE)
    const on = () => setWide(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return wide
}

const hasContent = (id: string | null) => !!id && (id.startsWith('bld:') || id.startsWith('svc:') || !id.includes(':'))

/**
 * One non-modal sheet for every selection (R16.15, R16.16). The world keeps running behind it.
 * Wide: a 380 px panel over the right edge of the town (it moves to the left edge when the focused
 * element would be hidden under it). Narrow: a bottom sheet of at most 70% of the viewport height.
 * Focus goes to the heading when it opens; Esc or the close button returns focus to the opener.
 */
export function InfoSheet({ selected, onClose, agency, production, station, health, factory }: Props) {
  const wide = useWide()
  const ref = useRef<HTMLElement>(null)
  const opener = useRef<HTMLElement | SVGElement | null>(null)
  const [side, setSide] = useState<'right' | 'left'>('right')
  const open = hasContent(selected)

  const close = () => {
    const back = opener.current
    opener.current = null
    onClose()
    if (back?.isConnected) back.focus()
  }
  const closeRef = useRef(close)
  useEffect(() => {
    closeRef.current = close
  })

  // Remember what opened the sheet, then move focus to the heading.
  useEffect(() => {
    const el = ref.current
    if (!open || !el) return
    const active = document.activeElement
    if ((active instanceof HTMLElement || active instanceof SVGElement) && active !== document.body && !el.contains(active)) opener.current = active
    const h = el.querySelector<HTMLElement>('h2')
    if (h) {
      h.tabIndex = -1
      h.focus()
    }
  }, [selected, open])

  // Esc closes; a focused element under the sheet makes it move to the other edge (wide) or scroll into view (narrow).
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current()
    }
    const onFocus = (e: FocusEvent) => {
      const el = ref.current
      const t = e.target
      if (!el || !(t instanceof Element) || el.contains(t)) return
      const s = el.getBoundingClientRect()
      const r = t.getBoundingClientRect()
      const covered = r.left >= s.left && r.right <= s.right && r.top >= s.top && r.bottom <= s.bottom
      if (covered && wide) setSide((v) => (v === 'right' ? 'left' : 'right'))
      if (!wide && r.bottom > s.top) t.scrollIntoView({ block: 'center' })
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('focusin', onFocus)
    // Room under the page so a bottom sheet never has to cover the last line.
    if (!wide) document.body.style.paddingBottom = '70vh'
    return () => {
      document.body.style.paddingBottom = ''
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('focusin', onFocus)
    }
  }, [open, wide])

  if (!open || !selected) return null
  const bld = selected.startsWith('bld:') ? selected.slice(4) : null
  const card = bld === 'agency' ? <AgencyCard {...agency} /> : bld === 'production' ? <ProductionCard {...production} /> : bld === 'station' ? <StationCard {...station} /> : null
  if (bld && !card) return null

  const place = wide ? `fixed inset-y-0 w-[380px] ${side === 'right' ? 'right-0' : 'left-0'} overflow-y-auto border-l` : 'fixed inset-x-0 bottom-0 max-h-[70vh] overflow-y-auto border-t'
  return (
    <section
      ref={ref}
      data-sheet={bld ?? selected}
      data-place={wide ? side : 'bottom'}
      aria-label="Details"
      className={`${place} z-20 border-violet-200 bg-white/95 p-3 shadow-xl`}
    >
      {card ? (
        <div className="relative [&_h2]:pr-8">
          {card}
          <button className="absolute right-2 top-2 rounded px-1 text-sm text-gray-500 hover:text-gray-800" onClick={close} aria-label="Close">✕</button>
        </div>
      ) : (
        <InfoPanel slug={selected} onClose={close} health={health} factory={factory} />
      )}
    </section>
  )
}
