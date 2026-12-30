import { useEffect, useRef } from 'react'
import { embedUrl, folktaleCredit, formatTime, type Program } from '../programs'
import { useFolktaleMedia } from '../useFolktaleMedia'
import type { Block } from '../useChannel'
import type { Spot } from '../useCmPipeline'
import { CmPlayer } from './CmPlayer'

const YT_ORIGIN = 'https://www.youtube-nocookie.com'

function VideoPlayer({ program, onEnded }: { program: Program; onEnded: () => void }) {
  const ref = useRef<HTMLIFrameElement>(null)

  // YouTube tells the page about state changes by postMessage once we say we are listening.
  useEffect(() => {
    const handle = (e: MessageEvent) => {
      if (e.origin !== YT_ORIGIN || e.source !== ref.current?.contentWindow) return
      try {
        const d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data
        if (d?.event === 'onStateChange' && d.info === 0) onEnded() // ended
        if (d?.event === 'onError') onEnded() // cannot play: move on to the next block
      } catch {
        /* not a message we understand */
      }
    }
    window.addEventListener('message', handle)
    return () => window.removeEventListener('message', handle)
  }, [onEnded])

  return (
    <div className="aspect-video w-full overflow-hidden rounded-lg bg-black">
      <iframe
        ref={ref}
        key={program.id}
        className="h-full w-full"
        src={embedUrl(program.youtubeId!)}
        title={`${program.title} (official video)`}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
        onLoad={() =>
          ref.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), YT_ORIGIN)
        }
      />
    </div>
  )
}

/** Plays one part of a folktale from short-lived presigned URLs. The browser loads media straight from S3. */
function FolktaleScreen({ program, onEnded }: { program: Program; onEnded: () => void }) {
  const f = program.folktale!
  const media = useFolktaleMedia(f.workId, f.part)
  if (media.status === 'error') {
    return (
      <div className="flex min-h-44 items-center justify-center rounded-lg bg-indigo-950 p-4 text-center text-sm text-white" role="status">
        This folktale cannot be played right now.
      </div>
    )
  }
  if (media.status === 'loading') {
    return <div className="flex min-h-44 items-center justify-center rounded-lg bg-indigo-950 p-4 text-sm text-white" role="status">Loading the folktale...</div>
  }
  return (
    <div className="aspect-video w-full overflow-hidden rounded-lg bg-black">
      <video key={program.id} crossOrigin="anonymous" className="h-full w-full" src={media.videoUrl} autoPlay muted playsInline controls onEnded={onEnded} onError={onEnded} aria-label={program.title}>
        <track kind="captions" srcLang="en" label="English" src={media.captionsUrl} default />
      </video>
    </div>
  )
}

function ArticleScreen({ program, sceneIndex, startedAt }: { program: Program; sceneIndex: number; startedAt: number }) {
  const scenes = program.scenes ?? []
  const scene = scenes[Math.min(sceneIndex, scenes.length - 1)]
  return (
    <div>
      <div className="flex min-h-44 flex-col justify-center rounded-lg bg-indigo-950 p-4 text-center text-white" role="status">
        <span className="mx-auto mb-2 rounded-full bg-pink-500 px-2 py-0.5 text-xs font-bold">
          KIRO TALK · {Math.min(sceneIndex, scenes.length - 1) + 1}/{scenes.length}
        </span>
        <p className="text-lg font-bold leading-tight">{scene?.title}</p>
        <p className="mt-1 text-sm text-gray-200">{scene?.text}</p>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded bg-gray-200" aria-hidden="true">
        <div key={startedAt} className="cm-progress h-full bg-pink-500" style={{ animationDuration: `${program.seconds}s` }} />
      </div>
    </div>
  )
}

function NewsScreen({ block, sceneIndex }: { block: Extract<Block, { type: 'news' }>; sceneIndex: number }) {
  const scene = block.scenes[Math.min(sceneIndex, block.scenes.length - 1)]
  const total = block.scenes.reduce((n, x) => n + x.ms, 0)
  const drill = !!block.event.drill
  return (
    <section className="w-full rounded-xl border-2 border-red-600 bg-white p-3 shadow-sm" aria-label="Breaking news">
      <div className="flex min-h-44 flex-col justify-center rounded-lg bg-red-800 p-4 text-center text-white" role="alert">
        <span className="mx-auto mb-2 rounded-full bg-white px-2 py-0.5 text-xs font-bold text-red-700">{scene.label}</span>
        <p className="text-lg font-bold leading-tight">{scene.title}</p>
        <p className="mt-1 text-sm text-red-50">{scene.text}</p>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded bg-gray-200" aria-hidden="true">
        <div key={block.startedAt} className="cm-progress h-full bg-red-600" style={{ animationDuration: `${total / 1000}s` }} />
      </div>
      <p className="mt-2 text-xs text-gray-600">
        {drill ? (
          <>This is a <b>drill</b>. Nothing is wrong. It shows how the station reacts to an AWS Health alert.</>
        ) : (
          <>
            Source:{' '}
            <a className="text-violet-700 underline" href="https://health.aws.amazon.com/health/status" target="_blank" rel="noopener noreferrer">
              AWS Health Dashboard
            </a>
          </>
        )}
      </p>
    </section>
  )
}

interface Props {
  block: Block | null
  sceneIndex: number
  remaining: string | null
  spot: Spot | null
  cmWaiting: boolean
  onSkip: () => void
  onVideoEnded: (id: string) => void
}

/** Test pattern shown while the station has no program yet. */
function StandBy({ resuming }: { resuming?: boolean }) {
  return (
    <section className="w-full rounded-xl border border-gray-300 bg-white p-3 shadow-sm" aria-label="Stand by">
      <div className="overflow-hidden rounded-lg" role="status">
        <div
          className="h-28"
          style={{
            background:
              'linear-gradient(90deg,#c0c0c0 0 14.3%,#c0c000 0 28.6%,#00c0c0 0 42.9%,#00c000 0 57.2%,#c000c0 0 71.5%,#c00000 0 85.8%,#0000c0 0)',
          }}
          aria-hidden="true"
        />
        <div className="bg-gray-900 py-3 text-center text-sm font-bold tracking-widest text-white">PLEASE STAND BY</div>
      </div>
      <p className="mt-2 text-xs text-gray-600">
        {resuming
          ? 'The news flash is over. The regular broadcast resumes in a moment.'
          : 'The production company has not delivered a program yet. The station will start as soon as one arrives.'}
      </p>
    </section>
  )
}

/** The screen of the channel: a program, or the commercial break. */
export function OnAir({ block, sceneIndex, remaining, spot, cmWaiting, onSkip, onVideoEnded }: Props) {
  if (block?.type === 'standby') return <StandBy resuming={block.resuming} />
  if (block?.type === 'news') return <NewsScreen block={block} sceneIndex={sceneIndex} />
  if (!block || block.type === 'break' || (spot?.playing && block.type !== 'program')) {
    return (
      <div>
        <p className="mb-1 text-xs font-bold text-red-600">COMMERCIAL BREAK</p>
        <CmPlayer spot={spot} />
      </div>
    )
  }
  if (block.type !== 'program') return null
  const { program } = block
  return (
    <section className="w-full rounded-xl border border-amber-300 bg-white p-3 shadow-sm" aria-label="Program on air">
      <p className="mb-1 flex items-center justify-between text-xs font-bold text-pink-700">
        <span>{program.kind === 'video' ? 'SHOW · OFFICIAL VIDEO' : program.kind === 'folktale' ? 'SHOW · FOLKTALE' : 'SHOW · KIRO TALK'}</span>
        <span className="text-gray-500">{remaining} left of {formatTime(program.seconds)}</span>
      </p>
      {program.kind === 'video' ? (
        <VideoPlayer program={program} onEnded={() => onVideoEnded(program.id)} />
      ) : program.kind === 'folktale' ? (
        <FolktaleScreen program={program} onEnded={() => onVideoEnded(program.id)} />
      ) : (
        <ArticleScreen program={program} sceneIndex={sceneIndex} startedAt={block.startedAt} />
      )}
      <p className="mt-2 text-sm font-bold text-gray-800">{program.title}</p>
      <p className="text-xs text-gray-600">{program.summary}</p>
      <p className="mt-1 text-xs text-gray-600">
        Source:{' '}
        <a className="text-violet-700 underline" href={program.source.url} target="_blank" rel="noopener noreferrer">
          {program.source.name}
        </a>
      </p>
      {program.folktale && <p className="text-xs text-gray-600" data-testid="folktale-credit">{folktaleCredit(program.folktale)}</p>}
      {program.kind === 'video' && <p className="text-xs text-gray-500">The video starts muted. Use the player to turn the sound on.</p>}
      <button
        onClick={onSkip}
        className="mt-2 rounded-lg border border-pink-300 px-2 py-1 text-xs font-medium text-pink-800 hover:bg-pink-50"
      >
        {cmWaiting ? 'Skip to the next break' : 'Skip to the next program'}
      </button>
    </section>
  )
}
