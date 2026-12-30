import type { Tip } from './tooltip'

/** Compact summary of the selected building or Kiro. The full details stay in the existing sheet. */
export function SelectionCard({ tip, onClear }: { tip: Tip | null; onClear: () => void }) {
  if (!tip) return null
  return (
    <section className="city-selection" data-selection aria-label="Selection summary">
      <h2>{tip.title}</h2>
      <ul>
        {tip.lines.map((l) => <li key={l}>{l}</li>)}
      </ul>
      <button type="button" className="city-link" onClick={onClear} aria-label="Clear selection summary">Hide</button>
    </section>
  )
}
