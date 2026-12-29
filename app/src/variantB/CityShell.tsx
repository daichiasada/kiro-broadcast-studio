import type { ReactNode } from 'react'

/** Variant B entry. Slice 2 stub: renders the A layout it is given. Slice 3 adds the HUD and build menu around it. */
export default function CityShell({ children }: { children: ReactNode }) {
  return <>{children}</>
}
