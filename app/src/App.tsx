import { useState } from 'react'
import { resetGuest } from './guest'
import { InfoPanel } from './components/InfoPanel'
import { CmPanel } from './components/CmPanel'
import { EventPanel } from './components/EventPanel'
import { Station } from './components/Station'
import { useChannel } from './useChannel'
import { useCmPipeline } from './useCmPipeline'
import { useEvents } from './useEvents'
import { useStation } from './useStation'

export default function App() {
  const { station, status, error, retry, setKiro, setKiroIf } = useStation()
  const { bubbles, log, busy, run } = useEvents(setKiro, setKiroIf)
  const cm = useCmPipeline(setKiro, setKiroIf, run)
  const channel = useChannel(status === 'ready', setKiro, cm.playBreak)
  const [selected, setSelected] = useState<string | null>(null)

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

      <div className="grid w-full gap-4 md:grid-cols-[1fr_340px]">
        <Station station={station} selected={selected} tv={cm.spot?.playing ? 'cm' : 'show'} tape={cm.job ? (cm.job.phase === 'creating' ? 'desk' : 'transit') : 'hidden'} shelf={cm.shelf} report={cm.reportFlying} bubbles={{ ...cm.bubbles, ...channel.bubbles, ...bubbles }} onSelect={setSelected} />
        <div className="flex flex-col gap-4">
          <CmPanel
            job={cm.job}
            library={cm.library}
            upNext={cm.upNext}
            spot={cm.spot}
            reports={cm.reports}
            block={channel.block}
            guide={channel.guide}
            sceneIndex={channel.sceneIndex}
            remaining={channel.remaining}
            onSkip={channel.skipToBreak}
            onVideoEnded={channel.videoEnded}
          />
          <InfoPanel slug={selected} onClose={() => setSelected(null)} />
        </div>
      </div>
      <EventPanel busy={busy} agencyBusy={!!cm.job} disabled={status !== 'ready'} log={log} onRun={(t) => void run(t)} onRequestCm={cm.requestCm} />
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
      </footer>
    </main>
  )
}
