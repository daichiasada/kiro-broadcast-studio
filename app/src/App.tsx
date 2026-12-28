import { useState } from 'react'
import { useAlive } from './useAlive'
import { useReducedMotion } from './useReducedMotion'
import { resetGuest } from './guest'
import { InfoSheet } from './components/InfoSheet'
import { OnAir } from './components/OnAir'
import { EventPanel } from './components/EventPanel'
import { Station } from './components/Station'
import { serviceTiles } from './awsServices'
import { beaconOf, DRILL_EVENT, type HealthEvent } from './health'
import { useChannel } from './useChannel'
import { useHealth } from './useHealth'
import { useCmPipeline } from './useCmPipeline'
import { useProduction } from './useProduction'
import { useEvents } from './useEvents'
import { useStation } from './useStation'
import { KIRO_TRADEMARK_NOTICE } from './brand'

export default function App() {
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
    window.setTimeout(() => {
      for (const k of ['gateway', 'producer', 'master_control', 'ops', 'viewer1', 'viewer3', 'engineer']) say(k, null)
    }, 8000)
  }
  const alertNews = (_e: HealthEvent) => {
    setKiro('gateway', { state: 'alert' })
    prod.say('gateway', 'Alert from AWS Health received! Passing it to Master Control.')
  }
  const orderNews = (_e: HealthEvent) => {
    setKiro('master_control', { state: 'alert' })
    prod.say('master_control', 'EMERGENCY! Cut to the news flash now!')
  }
  const endNews = (_e: HealthEvent) => {
    for (const k of ['gateway', 'producer', 'ops', 'program_creator', 'viewer1', 'viewer2', 'viewer3']) setKiroIf(k, 'alert', { state: 'idle' })
    setKiroIf('master_control', 'work', { state: 'idle' })
    prod.say('master_control', 'All clear. Handing the channel back to Programming.')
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
  const tiles = serviceTiles({ beacon, lastSource })
  const [selected, setSelected] = useState<string | null>(null)
  const eventBubbles = { ...cm.bubbles, ...prod.bubbles, ...bubbles }
  const reducedMotion = useReducedMotion()
  const alive = useAlive({
    ready: status === 'ready',
    states: Object.fromEntries(Object.entries(station).map(([slug, rt]) => [slug, rt.state])),
    bubbles: eventBubbles,
    quiet: !!channel.newsEvent || allClear,
    reducedMotion,
  })

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col items-center gap-4 p-4">
      <header className="text-center">
        <h1 className="text-2xl font-bold text-violet-900">Kiro Broadcast Studio</h1>
        <p className="text-sm text-gray-600">Meet the Kiros who keep the broadcast on air.</p>
      </header>

      {status === 'loading' && <p role="status" className="text-gray-600">Waking up the studio...</p>}
      {status === 'error' && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          Could not reach the studio. {error}{' '}
          <button className="underline" onClick={retry}>Try again</button>
        </div>
      )}

      <div className="grid w-full gap-4">
        <Station station={station} selected={selected} tv={channel.block?.type === 'news' ? 'news' : channel.block?.type === 'standby' || !channel.block ? 'standby' : cm.spot?.playing ? 'cm' : 'show'} tiles={tiles} block={channel.block} emergency={channel.block?.type === 'news'} tape={cm.job ? (cm.job.phase === 'delivering' ? 'transit' : 'desk') : 'hidden'} shelf={cm.shelf} report={cm.reportFlying} reel={prod.job?.phase === 'delivering' ? 'transit' : prod.job?.phase === 'producing' ? 'desk' : 'hidden'} programShelf={prod.shelf} programReport={prod.reportFlying} bubbles={eventBubbles} blinking={alive.blinking} habit={alive.habit} ambient={alive.ambient} onSelect={setSelected} />
        <div>
          <h2 className="mb-1 text-xs font-bold uppercase text-amber-700">4. On air</h2>
          <OnAir
            block={channel.block}
            sceneIndex={channel.sceneIndex}
            remaining={channel.remaining}
            spot={cm.spot}
            cmWaiting={!!cm.upNext}
            onSkip={channel.skipToBreak}
            onVideoEnded={channel.videoEnded}
          />
        </div>
      </div>
      <EventPanel busy={busy} agencyBusy={!!cm.job} newsOn={!!channel.newsEvent} health={{ ...beacon, events: health.events }} onDrill={() => channel.interrupt(DRILL_EVENT)} disabled={status !== 'ready'} onRun={(t) => void run(t)} nextRunAt={cm.nextRunAt} onRunAgent={cm.runNow} />
      <InfoSheet
        selected={selected}
        onClose={() => setSelected(null)}
        agency={{ job: cm.job, nextRunAt: cm.nextRunAt, lastRun: cm.lastRun, reports: cm.reports, disabled: status !== 'ready', onRunAgent: cm.runNow }}
        production={{ prodJob: prod.job, programLibrary: prod.library, programReports: prod.reports }}
        station={{ block: channel.block, upNext: cm.upNext, guide: prod.guide, programLibrary: prod.library, library: cm.library, log }}
      />
      <footer className="pb-4 text-xs text-gray-500">
        You are playing as an automatic guest. No sign-up needed.{' '}
        <button
          className="underline"
          onClick={() => {
            resetGuest()
            location.reload()
          }}
        >
          Start with a fresh station
        </button>
        <p className="mt-2" data-testid="trademark-notice">{KIRO_TRADEMARK_NOTICE}</p>
      </footer>
    </main>
  )
}
