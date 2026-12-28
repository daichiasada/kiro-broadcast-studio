import { serviceById } from '../awsServices'
import { kiroBySlug } from '../catalog'
import { personaLine } from '../persona'

export function InfoPanel({ slug, onClose }: { slug: string | null; onClose: () => void }) {
  const svc = slug?.startsWith('svc:') ? serviceById(slug.slice(4)) : undefined
  if (svc) {
    return (
      <section className="rounded-xl border border-sky-200 bg-white p-4 shadow-sm" aria-live="polite">
        <div className="flex items-start justify-between gap-2">
          <h2 className="text-lg font-bold text-sky-900">{svc.name}</h2>
          <button className="text-sm text-gray-500 hover:text-gray-800" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <p className="mt-1 inline-block rounded-full bg-sky-100 px-2 py-0.5 text-xs text-sky-800">
          {svc.buildTool ? 'Build tool' : 'Runs this world'}
        </p>
        <p className="mt-2 text-sm text-gray-700">{svc.what}</p>
        <p className="mt-2 text-xs font-bold text-gray-500">Where you see it</p>
        <p className="text-sm text-gray-700">{svc.where}</p>
        <a className="mt-2 inline-block text-sm text-violet-700 underline" href={svc.docUrl} target="_blank" rel="noopener noreferrer">
          Official documentation
        </a>
      </section>
    )
  }
  const k = slug ? kiroBySlug(slug) : undefined
  if (!k) {
    return <p className="text-sm text-gray-500">Click a Kiro to see its role, or a tile in the cloud to see which AWS service runs this world.</p>
  }
  return (
    <section className="rounded-xl border border-violet-200 bg-white p-4 shadow-sm" aria-live="polite">
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-lg font-bold text-violet-900">{k.name}</h2>
        <button className="text-sm text-gray-500 hover:text-gray-800" onClick={onClose} aria-label="Close">✕</button>
      </div>
      <p className="text-sm font-medium text-gray-700">{k.role}</p>
      <p className="mt-1 inline-block rounded-full bg-violet-100 px-2 py-0.5 text-xs text-violet-800">Layer: {k.layer}</p>
      <p className="mt-1 text-sm text-gray-600" data-testid="persona-line">{personaLine(k)}</p>
      <p className="mt-2 text-sm text-gray-700">{k.blurb}</p>
    </section>
  )
}
