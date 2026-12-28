interface Props {
  /** The three lines from `statusLines` (R16.14). */
  lines: [string, string, string]
  /** Brings the On-air player into view (R16.17). */
  onWatch: () => void
}

/** The status strip: what is on air, what comes next and what the two companies do. Sticky on narrow screens. */
export function StatusStrip({ lines, onWatch }: Props) {
  return (
    <section data-status-strip aria-label="Station status" className="sticky top-0 z-10 flex w-full flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-violet-200 bg-white/95 px-3 py-2 text-sm text-gray-800 shadow-sm lg:static">
      <p className="font-semibold" aria-live="polite">{lines[0]}</p>
      <p>{lines[1]}</p>
      <p>{lines[2]}</p>
      <button onClick={onWatch} className="ml-auto rounded-lg border border-pink-300 bg-white px-3 py-1 text-sm font-medium text-pink-800 hover:bg-pink-50">
        Watch
      </button>
    </section>
  )
}
