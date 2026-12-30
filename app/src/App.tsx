import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ComponentProps } from 'react'
import { useAlive } from './useAlive'
import { useReducedMotion } from './useReducedMotion'
import { resetGuest } from './guest'
import { InfoSheet } from './components/InfoSheet'
import { OnAir } from './components/OnAir'
import { ActivityPanel } from './components/ActivityPanel'
import { record } from './useActivity'
import { OnAirDock, focusOnAir } from './components/OnAirDock'
import { StatusStrip } from './components/StatusStrip'
import { statusLines } from './town/status'
import { EventPanel } from './components/EventPanel'
import { Town } from './components/Town'
import { serviceTiles } from './awsServices'
import { beaconOf, DRILL_EVENT, type HealthEvent } from './health'
import { useChannel } from './useChannel'
import { useHealth } from './useHealth'
import { useFactory } from './useFactory'
import { factoryTileOf } from './factory'
import { useCmPipeline } from './useCmPipeline'
import { useProduction } from './useProduction'
import { useEvents } from './useEvents'
import { useStation } from './useStation'
import { KIRO_TRADEMARK_NOTICE } from './brand'
import { roomById } from './catalog'
import { browserStorage, resolveVariant, setStoredVariant, type Variant } from './ab/assign'
import { initTracking, startTimeBuckets, track } from './ab/track'
import type { CityProps } from './variantB/types'
import { BUILDING_BOX, CUTAWAY_VIEW, VIEW, type TownBuildingId } from './town/layout'

const BUILDING_IDS: TownBuildingId[] = ['agency', 'production', 'station']
const CityShell = lazy(() => import('./variantB/CityShell'))

export default function App() {
  const [ab, setAb] = useState(() => {
    const r = resolveVariant({ search: location.search, storage: browserStorage() })
    initTracking(r)
    return r
  })
  useEffect(() => {
    track('exposure')
    return startTimeBuckets()
  }, [])
  const switchVariant = (v: Variant) => {
    if (v === ab.variant) return
    setStoredVariant(browserStorage(), v)
    track('switch_variant', `${ab.variant}:${v}`)
    initTracking({ anon: ab.anon, variant: v })
    setAb({ ...ab, variant: v })
  }
  const { station, status, error, retry, setKiro, setKiroIf } = useStation()
  const [lastSource, setLastSource] = useState<'bedrock' | 'fallback' | null>(null)
  const { bubbles, log, busy, run } = useEvents(setKiro, setKiroIf, setLastSource)
  const cm = useCmPipeline(status === 'ready', setKiro, setKiroIf, run, setLastSource)
  const prod = useProduction(status === 'ready', setKiro, setKiroIf)
  // Emergency news. Order: Gateway receives the alert, Master Control orders the flash, the station cuts.
  // Breaking news is on, or its all-clear bubble is still up: no ambient bubble and no habit (R15.13).
  const [allClear, setAllClear] = useState(false)
  const startNews = (_e: HealthEvent) => {
    const say = prod.say
    setKiro('master_control', { state: 'work' }); say('master_control', 'The emergency feed is on air.')
    setKiro('producer', { state: 'alert' }); say('producer', "Understood. Stopping the show on Master Control's order.")
    setKiro('ops', { state: 'alert' }); say('ops', 'Checking whether our own systems are affected.')
    setKiro('program_creator', { state: 'alert' })
    for (const v of ['viewer1', 'viewer2', 'viewer3']) setKiro(v, { state: 'alert' })
    say('viewer1', "What's happening?!")
    say('viewer3', 'Breaking news!')
    say('engineer', 'I am watching the cloud. Stay calm.')
    record('engineer', 'conversation', 'I am watching the cloud. Stay calm.', { text: 'I am watching the cloud. Stay calm.', source: 'fixed' })
    record('master_control', 'decision', 'The cut is done: the emergency feed is on air.')
    window.setTimeout(() => {
      for (const k of ['gateway', 'producer', 'master_control', 'ops', 'viewer1', 'viewer3', 'engineer']) say(k, null)
    }, 8000)
  }
  const alertNews = (_e: HealthEvent) => {
    setKiro('gateway', { state: 'alert' })
    prod.say('gateway', 'Alert from AWS Health received! Passing it to Master Control.')
    record('gateway', 'conversation', 'Alert from AWS Health received! Passing it to Master Control.', { text: 'Alert from AWS Health received! Passing it to Master Control.', source: 'fixed' })
  }
  const orderNews = (_e: HealthEvent) => {
    setKiro('master_control', { state: 'alert' })
    prod.say('master_control', 'EMERGENCY! Cut to the news flash now!')
    record('master_control', 'decision', 'Ordered the emergency news flash.')
    record('master_control', 'conversation', 'EMERGENCY! Cut to the news flash now!', { text: 'EMERGENCY! Cut to the news flash now!', source: 'fixed' })
  }
  const endNews = (_e: HealthEvent) => {
    for (const k of ['gateway', 'producer', 'ops', 'program_creator', 'viewer1', 'viewer2', 'viewer3']) setKiroIf(k, 'alert', { state: 'idle' })
    setKiroIf('master_control', 'work', { state: 'idle' })
    prod.say('master_control', 'All clear. Handing the channel back to Programming.')
    record('master_control', 'decision', 'All clear. Handed the channel back to Programming.')
    setAllClear(true)
    window.setTimeout(() => {
      prod.say('master_control', null)
      setAllClear(false)
    }, 5000)
  }
  const channel = useChannel(
    status === 'ready',
    { pick: prod.pick, markAired: prod.markAired, cancelAired: prod.cancelAired, sendReport: prod.sendReport, delivered: prod.delivered },
    cm.playBreak,
    (slug, text) => prod.say(slug, text),
    { cancelBreak: cm.cancelBreak, onAlert: alertNews, onOrder: orderNews, onStart: startNews, onEnd: endNews },
  )
  const health = useHealth(status === 'ready', (e) => channel.interrupt(e))
  const drillOn = !!channel.newsEvent?.drill
  const beacon = beaconOf(health.status, health.events, drillOn)
  const factoryPoll = useFactory(status === 'ready')
  const factory = factoryTileOf(factoryPoll.status, factoryPoll.data)
  const tiles = serviceTiles({ beacon, lastSource, factory })
  const [selected, setSelected] = useState<string | null>(null)
  // The building whose cutaway is open (R16.10). It is set by selecting a building and never moves a Kiro.
  const [openBuilding, setOpenBuilding] = useState<TownBuildingId | null>(null)
  const buildingOf = (slug: string): string | null => {
    const rt = station[slug]
    return rt ? roomById(rt.room).building : null
  }
  const select = (id: string) => {
    setSelected(id)
    if (id.startsWith('bld:')) track('building_open', id.slice(4))
    else if (id.startsWith('svc:')) track('panel_open', id.slice(4))
    else track('kiro_click', id)
    if (id.startsWith('bld:')) {
      const b = id.slice(4) as TownBuildingId
      if (BUILDING_IDS.includes(b)) setOpenBuilding(b)
      return
    }
    // Another Kiro of the open building keeps the cutaway; anything else closes it.
    setOpenBuilding((cur) => (cur && buildingOf(id) === cur ? cur : null))
  }
  const focusBuilding = (b: TownBuildingId) => document.querySelector<HTMLElement | SVGElement>(`[data-building="${b}"]`)?.focus()
  const closeCutaway = () => {
    const b = openBuilding
    setOpenBuilding(null)
    setSelected(null)
    // The sheet returns focus to its opener first; the cutaway returns it to the building (R16.11).
    if (b) window.setTimeout(() => focusBuilding(b), 0)
  }
  const openRef = useRef({ openBuilding, station })
  useEffect(() => {
    openRef.current = { openBuilding, station }
  })
  // Keyboard focus moving to an element outside the open building (and its sheet) closes the cutaway.
  useEffect(() => {
    const onFocus = (e: FocusEvent) => {
      const { openBuilding: b, station: st } = openRef.current
      const t = e.target
      // Only keyboard focus counts: a mouse click on a button elsewhere (the drill, say) leaves the cutaway open.
      if (!b || !(t instanceof Element) || !t.matches(':focus-visible')) return
      if (t.closest('[data-sheet]') || t.closest(`[data-building="${b}"]`) || t.closest('[data-back-to-town]')) return
      const kiro = t.closest('[data-kiro]')?.getAttribute('data-kiro')
      if (kiro && st[kiro] && roomById(st[kiro].room).building === b) return
      setOpenBuilding(null)
      setSelected((cur) => (cur === `bld:${b}` ? null : cur))
    }
    document.addEventListener('focusin', onFocus)
    return () => document.removeEventListener('focusin', onFocus)
  }, [])
  const eventBubbles = { ...cm.bubbles, ...prod.bubbles, ...bubbles }
  const reducedMotion = useReducedMotion()
  const alive = useAlive({
    ready: status === 'ready',
    states: Object.fromEntries(Object.entries(station).map(([slug, rt]) => [slug, rt.state])),
    bubbles: eventBubbles,
    quiet: !!channel.newsEvent || allClear,
    reducedMotion,
  })

  // On a phone the town is MIN_TOWN_PX wide inside the pan area. Start with the station centered (R16.21).
  // With a cutaway open the svg is only as wide as the text needs (cutawayMinPx) and the pane centres the building
  // and does not pan, so the building is never cut at an edge.
  // The town pan position is remembered while no cutaway is open and restored when it closes.
  const panRef = useRef<HTMLDivElement>(null)
  const savedPan = useRef<number | null>(null)
  useLayoutEffect(() => {
    const pan = panRef.current
    if (!pan) return
    if (!openBuilding && savedPan.current !== null) {
      pan.scrollLeft = savedPan.current
      return
    }
    const cam = openBuilding ? CUTAWAY_VIEW[openBuilding] : VIEW
    const b = BUILDING_BOX[openBuilding ?? 'station']
    const mid = (b.x + b.w / 2 - cam.x) / cam.w
    pan.scrollLeft = Math.max(0, mid * pan.scrollWidth - pan.clientWidth / 2)
  }, [openBuilding])

  const lines = statusLines({ block: channel.block, spot: cm.spot, upNext: cm.upNext, job: cm.job, prodJob: prod.job })

  const townProps: ComponentProps<typeof Town> = {
    station, selected, tv: channel.block?.type === 'news' ? 'news' : channel.block?.type === 'standby' || !channel.block ? 'standby' : cm.spot?.playing ? 'cm' : 'show', tiles, block: channel.block, emergency: channel.block?.type === 'news',
    tape: cm.job ? (cm.job.phase === 'delivering' ? 'transit' : 'desk') : 'hidden', shelf: cm.shelf, report: cm.reportFlying,
    reel: prod.job?.phase === 'delivering' ? 'transit' : prod.job?.phase === 'producing' ? 'desk' : 'hidden', programShelf: prod.shelf, programReport: prod.reportFlying,
    bubbles: eventBubbles, blinking: alive.blinking, habit: alive.habit, ambient: alive.ambient, openBuilding, onAirLine: lines[0], onWatch: focusOnAir, onSelect: select,
  }
  const onAirProps: ComponentProps<typeof OnAir> = {
    block: channel.block, sceneIndex: channel.sceneIndex, remaining: channel.remaining, spot: cm.spot, cmWaiting: !!cm.upNext,
    onSkip: channel.skipToBreak, onVideoEnded: channel.videoEnded,
  }
  const sheetProps: ComponentProps<typeof InfoSheet> = {
    selected,
    onClose: () => (openBuilding ? closeCutaway() : setSelected(null)),
    agency: { job: cm.job, nextRunAt: cm.nextRunAt, lastRun: cm.lastRun, reports: cm.reports, disabled: status !== 'ready', onRunAgent: cm.runNow },
    production: { prodJob: prod.job, programLibrary: prod.library, programReports: prod.reports },
    station: { block: channel.block, upNext: cm.upNext, guide: prod.guide, programLibrary: prod.library, library: cm.library, log },
    health: { ...beacon, events: health.events },
    factory,
  }
  const onDrill = () => { track('drill_run'); channel.interrupt(DRILL_EVENT) }
  const onResetGuest = () => {
    resetGuest()
    location.reload()
  }
  const onPanScroll = (e: React.UIEvent<HTMLDivElement>) => { if (!openBuilding) savedPan.current = e.currentTarget.scrollLeft }

  const footer = (
  <footer className="pb-4 text-xs text-gray-500">
    You are playing as an automatic guest. No sign-up needed.{' '}
    <button
      className="underline"
      onClick={onResetGuest}
    >
      Start with a fresh station
    </button>
    <span className="ml-3" role="group" aria-label="Switch design">
      View:{' '}
      {(['a', 'b'] as const).map((v) => (
        <button
          key={v}
          className={`mx-0.5 px-1 underline ${ab.variant === v ? 'font-bold text-gray-700' : ''}`}
          aria-label={`Design ${v.toUpperCase()}`}
          aria-pressed={ab.variant === v}
          onClick={() => switchVariant(v)}
        >
          {v.toUpperCase()}
        </button>
      ))}
    </span>
    <p className="mt-2" data-testid="trademark-notice">{KIRO_TRADEMARK_NOTICE}</p>
  </footer>
  )

  const tree = (
    <main className="mx-auto flex min-h-screen max-w-[1500px] flex-col items-center gap-3 p-3">
      <header className="flex w-full flex-wrap items-baseline gap-x-3 text-left">
        <h1 className="text-xl font-bold text-violet-900">Kiro Broadcast Studio</h1>
        <p className="text-sm text-gray-600">Meet the Kiros who keep the broadcast on air.</p>
      </header>
      <StatusStrip lines={lines} onWatch={focusOnAir} />
      <EventPanel busy={busy} agencyBusy={!!cm.job} newsOn={!!channel.newsEvent} onDrill={onDrill} disabled={status !== 'ready'} onRun={(t) => void run(t)} onRunAgent={cm.runNow} />

      {status === 'loading' && <p role="status" className="text-gray-600">Waking up the studio...</p>}
      {status === 'error' && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          Could not reach the studio. {error}{' '}
          <button className="underline" onClick={retry}>Try again</button>
        </div>
      )}

      <div className="grid w-full items-start gap-3 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="grid min-w-0 gap-2">
        {openBuilding && (
          <button data-back-to-town className="justify-self-start rounded border border-violet-300 bg-white px-3 py-1 text-sm font-semibold text-violet-900" onClick={closeCutaway}>Back to town</button>
        )}
        <div ref={panRef} onScroll={onPanScroll} data-town-pan tabIndex={0} aria-label="Town map. Scroll sideways to see the rest of the town." className={`min-w-0 scroll-mt-16 ${openBuilding ? 'overflow-x-hidden' : 'overflow-x-auto'}`}>
        <Town {...townProps} />
        </div>
        </div>
        <OnAirDock>
          <OnAir {...onAirProps} />
          <ActivityPanel />
        </OnAirDock>
      </div>
      <InfoSheet {...sheetProps} />
      {footer}
    </main>
  )
  if (ab.variant === 'a') return tree
  const city: CityProps = {
    hud: { kiros: Object.keys(station).length, block: channel.block, programs: prod.library.length, cms: cm.library.length, beacon },
    actions: { busy, agencyBusy: !!cm.job, newsOn: !!channel.newsEvent, disabled: status !== 'ready', onRun: (t) => void run(t), onRunAgent: cm.runNow, onDrill, onResetGuest },
    status, error, retry, lines, onWatch: focusOnAir, town: townProps, panRef, onPanScroll, openBuilding, onBack: closeCutaway, onAir: onAirProps, sheet: sheetProps, footer,
  }
  return <Suspense fallback={tree}><CityShell {...city} /></Suspense>
}
