/** The Region this app runs in. Only events here interrupt the broadcast. */
export const HOME_REGION = 'ap-northeast-1'
export const HOME_REGION_NAME = 'Tokyo'

export interface HealthEvent {
  id: string
  regionCode: string
  regionName: string
  service: string
  serviceName: string
  summary: string
  headline: string
  message: string
  level: 'disruption' | 'degradation' | 'info'
  startedAt: number
  /** True for the practice event. It never comes from AWS Health. */
  drill?: boolean
}

/** A generic practice event shaped like the real ones. It names no real service on purpose. */
export const DRILL_EVENT: HealthEvent = {
  id: 'drill',
  regionCode: HOME_REGION,
  regionName: HOME_REGION_NAME,
  service: 'example-service',
  serviceName: 'Example service',
  summary: 'Practice alert',
  headline: 'Increased Error Rates (practice)',
  message: 'This is a practice alert. Nothing is wrong. It shows how the station reacts when AWS Health reports a problem in its home Region.',
  level: 'disruption',
  startedAt: 0,
  drill: true,
}

export const isHomeAlert = (e: HealthEvent) => e.regionCode === HOME_REGION && e.level !== 'info'

export type BeaconState = 'checking' | 'clear' | 'elsewhere' | 'alert' | 'offline'

export function beaconOf(status: 'checking' | 'ok' | 'offline', events: HealthEvent[], drill: boolean): { state: BeaconState; text: string } {
  if (drill || (status === 'ok' && events.some(isHomeAlert))) return { state: 'alert', text: `ALERT in ${HOME_REGION_NAME}` }
  if (status === 'checking') return { state: 'checking', text: 'Checking...' }
  if (status === 'offline') return { state: 'offline', text: 'Feed offline' }
  const elsewhere = events.filter((e) => !isHomeAlert(e) && e.level !== 'info').length
  if (elsewhere > 0) return { state: 'elsewhere', text: `${elsewhere} open event${elsewhere === 1 ? '' : 's'} elsewhere` }
  return { state: 'clear', text: `All clear in ${HOME_REGION_NAME}` }
}

export interface NewsScene { label: string; title: string; text: string; ms: number }
export const NEWS_SCENE_MS = 10000

/** The bulletin: what happened, what AWS says, what it means for us. About 30 seconds. */
export function buildBulletin(e: HealthEvent): NewsScene[] {
  const prefix = e.drill ? 'DRILL · ' : ''
  return [
    {
      label: `${prefix}BREAKING NEWS`,
      title: `${e.serviceName}: ${e.headline}`,
      text: `AWS Health reports a problem in the ${e.regionName} Region (${e.regionCode}).`,
      ms: NEWS_SCENE_MS,
    },
    { label: `${prefix}WHAT AWS SAYS`, title: e.summary, text: e.message || 'AWS has not shared details yet.', ms: NEWS_SCENE_MS },
    {
      label: `${prefix}WHAT IT MEANS FOR US`,
      title: `Our home Region is ${HOME_REGION_NAME}`,
      text: 'The station is stopping the regular broadcast while the team checks the impact. Programs resume shortly.',
      ms: NEWS_SCENE_MS,
    },
  ]
}
