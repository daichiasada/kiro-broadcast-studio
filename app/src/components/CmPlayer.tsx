import type { Spot } from '../useCmPipeline'

/** "On air" screen: shows the current scene of the CM spot and its sources. */
export function CmPlayer({ spot }: { spot: Spot | null }) {
  const scene = spot?.playing ? spot.scenes[spot.index] : null
  return (
    <section className="w-full rounded-xl border border-amber-300 bg-white p-4 shadow-sm" aria-label="Commercial on air">
      <div
        className="flex h-44 flex-col justify-center rounded-lg bg-gray-900 p-4 text-center text-white"
        role="status"
      >
        {scene ? (
          <>
            <span
              className={`mx-auto mb-2 rounded-full px-2 py-0.5 text-xs font-bold ${
                scene.update?.product === 'Kiro' ? 'bg-violet-500' : scene.update ? 'bg-amber-500 text-gray-900' : 'bg-red-600'
              }`}
            >
              {scene.label}
            </span>
            <p className="text-lg font-bold leading-tight">{scene.title}</p>
            <p className="mt-1 text-sm text-gray-200">{scene.text}</p>
          </>
        ) : (
          <p className="text-sm text-gray-400">No commercial on air. Ask the ad agency for a CM.</p>
        )}
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded bg-gray-200" aria-hidden="true">
        {spot?.playing && (
          <div key={spot.id} className="cm-progress h-full bg-amber-500" style={{ animationDuration: `${spot.seconds}s` }} />
        )}
      </div>
      {spot && (
        <div className="mt-3 text-xs text-gray-600">
          <p className="font-bold">{spot.playing ? 'Sources for this spot' : 'Last spot aired'} ({spot.seconds}s, play {spot.playNo})</p>
          <ul className="mt-1 space-y-0.5">
            {spot.items.map((u) => (
              <li key={u.id}>
                <span className="font-medium">{u.product}:</span>{' '}
                <a className="text-violet-700 underline" href={u.source} target="_blank" rel="noopener noreferrer">
                  {u.headline}
                </a>{' '}
                <span className="text-gray-400">({u.asOf})</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
