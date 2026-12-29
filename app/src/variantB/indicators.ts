import type { BeaconState } from '../health'
import type { Block } from '../useChannel'

/** The tone of a HUD chip. It picks the lamp colour; the words carry the meaning too, so colour is never the only cue. */
export type Tone = 'on' | 'warn' | 'off' | 'alert'
export type IconId = 'kiro' | 'onair' | 'program' | 'cm' | 'city' | 'clock'

export interface Indicator {
  id: 'kiros' | 'onair' | 'programs' | 'cms' | 'city' | 'clock'
  icon: IconId
  /** Short caption above the value. */
  label: string
  value: string
  tone: Tone
  /** Full sentence for assistive technology. */
  aria: string
}

export interface IndicatorInput {
  kiros: number
  block: Block | null
  programs: number
  cms: number
  beacon: { state: BeaconState; text: string }
  now: number
}

const pad = (n: number) => String(n).padStart(2, '0')

/** Local time as HH:MM. */
export function formatClock(now: number): string {
  const d = new Date(now)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** What the channel is doing, in two words or fewer. */
export function onAirState(block: Block | null): { value: string; tone: Tone } {
  if (!block || block.type === 'standby') return { value: 'Stand by', tone: 'off' }
  if (block.type === 'news') return { value: 'Breaking news', tone: 'alert' }
  if (block.type === 'break') return { value: 'CM break', tone: 'on' }
  return { value: 'Program', tone: 'on' }
}

export const beaconTone = (s: BeaconState): Tone => (s === 'clear' ? 'on' : s === 'elsewhere' ? 'warn' : s === 'alert' ? 'alert' : 'off')

/** The six HUD chips, derived from state the app already holds (R3.1). */
export function deriveIndicators(i: IndicatorInput): Indicator[] {
  const air = onAirState(i.block)
  const clock = formatClock(i.now)
  return [
    { id: 'kiros', icon: 'kiro', label: 'Kiros', value: String(i.kiros), tone: 'on', aria: `${i.kiros} Kiros in town` },
    { id: 'onair', icon: 'onair', label: 'On air', value: air.value, tone: air.tone, aria: `On air: ${air.value}` },
    { id: 'programs', icon: 'program', label: 'Programs', value: String(i.programs), tone: 'on', aria: `${i.programs} programs in the library` },
    { id: 'cms', icon: 'cm', label: 'CMs', value: String(i.cms), tone: 'on', aria: `${i.cms} CMs in the library` },
    { id: 'city', icon: 'city', label: 'City status', value: i.beacon.text, tone: beaconTone(i.beacon.state), aria: `City status: ${i.beacon.text}` },
    { id: 'clock', icon: 'clock', label: 'Time', value: clock, tone: 'off', aria: `Time ${clock}` },
  ]
}
