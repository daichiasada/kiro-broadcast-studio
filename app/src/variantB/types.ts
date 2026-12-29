import type { ComponentProps, ReactNode, RefObject, UIEvent } from 'react'
import type { InfoSheet } from '../components/InfoSheet'
import type { OnAir } from '../components/OnAir'
import type { Town } from '../components/Town'
import type { EventType } from '../events'
import type { TownBuildingId } from '../town/layout'
import type { IndicatorInput } from './indicators'

/** Everything App computes that variant B shows. App owns the hooks; B only draws (R3.9). */
export interface CityProps {
  /** Inputs of the HUD chips, without the clock (the HUD reads the time itself). */
  hud: Omit<IndicatorInput, 'now'>
  /** The same handlers and disabled rules as the demo bar of variant A. */
  actions: {
    busy: boolean
    agencyBusy: boolean
    newsOn: boolean
    disabled: boolean
    onRun: (type: EventType) => void
    onRunAgent: () => void
    onDrill: () => void
    onResetGuest: () => void
  }
  status: 'loading' | 'ready' | 'error'
  error: string | null
  retry: () => void
  lines: [string, string, string]
  onWatch: () => void
  town: ComponentProps<typeof Town>
  panRef: RefObject<HTMLDivElement | null>
  onPanScroll: (e: UIEvent<HTMLDivElement>) => void
  openBuilding: TownBuildingId | null
  onBack: () => void
  onAir: ComponentProps<typeof OnAir>
  sheet: ComponentProps<typeof InfoSheet>
  /** The footer of A (guest note, View switch, trademark notice), so B keeps the switch. */
  footer: ReactNode
}
