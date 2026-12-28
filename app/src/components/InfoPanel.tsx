import { kiroBySlug, personBySlug } from '../catalog'

export function InfoPanel({ slug, onClose }: { slug: string | null; onClose: () => void }) {
  const person = slug ? personBySlug(slug) : undefined
  const k = slug ? kiroBySlug(slug) : undefined
  if (person) {
    return (
      <section className="rounded-xl border border-amber-200 bg-white p-4 shadow-sm" aria-live="polite">
        <div className="flex items-start justify-between gap-2">
          <h2 className="text-lg font-bold text-amber-900">{person.name}</h2>
          <button className="text-sm text-gray-500 hover:text-gray-800" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <p className="text-sm font-medium text-gray-700">{person.role}</p>
        <p className="mt-1 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">Human, not a Kiro</p>
        <p className="mt-2 text-sm text-gray-700">{person.blurb}</p>
      </section>
    )
  }
  if (!k) {
    return <p className="text-sm text-gray-500">Click a Kiro or a person to see their role. Kiros also show the IT layer they look after.</p>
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
