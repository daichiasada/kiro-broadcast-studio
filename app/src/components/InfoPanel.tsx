import { kiroBySlug } from '../catalog'

export function InfoPanel({ slug, onClose }: { slug: string | null; onClose: () => void }) {
  const k = slug ? kiroBySlug(slug) : undefined
  if (!k) {
    return <p className="text-sm text-gray-500">Click a Kiro to see its role and the layer it looks after.</p>
  }
  return (
    <section className="rounded-xl border border-violet-200 bg-white p-4 shadow-sm" aria-live="polite">
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-lg font-bold text-violet-900">{k.name}</h2>
        <button className="text-sm text-gray-500 hover:text-gray-800" onClick={onClose} aria-label="Close">✕</button>
      </div>
      <p className="text-sm font-medium text-gray-700">{k.role}</p>
      <p className="mt-1 inline-block rounded-full bg-violet-100 px-2 py-0.5 text-xs text-violet-800">Layer: {k.layer}</p>
      <p className="mt-2 text-sm text-gray-700">{k.blurb}</p>
    </section>
  )
}
