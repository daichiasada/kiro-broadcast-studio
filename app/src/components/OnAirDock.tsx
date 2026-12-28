import type { ReactNode } from 'react'

/** The id that "Watch" and the "On air" sign scroll to (R16.17). */
export const ON_AIR_ID = 'on-air'

/** Brings the dock into view and puts keyboard focus on its heading. The player is not touched. */
export function focusOnAir() {
  const dock = document.getElementById(ON_AIR_ID)
  if (!dock) return
  dock.scrollIntoView({ block: 'start' })
  dock.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true })
}

/**
 * The On-air dock. It holds the player (`OnAir`) and is rendered at all times: never unmounted, never `display: none`,
 * so the YouTube iframe keeps playing while sheets and cutaways open and close (R16.17).
 */
export function OnAirDock({ children }: { children: ReactNode }) {
  return (
    <section data-onair id={ON_AIR_ID} aria-labelledby="on-air-heading" className="w-full scroll-mt-14 lg:scroll-mt-0">
      <h2 id="on-air-heading" tabIndex={-1} className="mb-1 text-xs font-bold uppercase text-amber-700">On air</h2>
      {children}
    </section>
  )
}
