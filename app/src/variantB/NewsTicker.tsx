import { useState } from 'react'
import { useReducedMotion } from '../useReducedMotion'
import type { TickerItem } from './ticker'

const SHOWN_STATIC = 3

/**
 * A news strip of events the app already has. It scrolls, pauses on hover and focus and has a Pause button.
 * With reduced motion it is a static list. Only the newest event log line is announced, politely (R3.7).
 */
export function NewsTicker({ items }: { items: TickerItem[] }) {
  const reduced = useReducedMotion()
  const [paused, setPaused] = useState(false)
  const chars = items.reduce((n, i) => n + i.text.length, 0)
  const seconds = Math.max(20, Math.round(chars / 7))
  const list = (hidden: boolean) => (
    <ul className="city-ticker-list" aria-hidden={hidden || undefined}>
      {items.map((i) => (
        <li key={i.id} data-tone={i.tone}>{i.text}</li>
      ))}
    </ul>
  )
  return (
    <section className="city-ticker" aria-label="News ticker" data-ticker data-paused={paused || undefined} data-static={reduced || undefined}>
      <span className="city-ticker-tag">NEWS</span>
      {reduced ? (
        <ul className="city-ticker-static">
          {items.slice(0, SHOWN_STATIC).map((i) => (
            <li key={i.id} data-tone={i.tone}>{i.text}</li>
          ))}
        </ul>
      ) : (
        <div className="city-ticker-view" tabIndex={0} role="group" aria-label="Latest news, scrolling. Hover or focus to pause." style={{ ['--ticker-s' as string]: `${seconds}s` }}>
          <div className="city-ticker-track">
            {list(false)}
            {list(true)}
          </div>
        </div>
      )}
      {!reduced && (
        <button type="button" className="city-ticker-btn" aria-pressed={paused} onClick={() => setPaused((p) => !p)}>{paused ? 'Play' : 'Pause'}</button>
      )}
      <p className="sr-only" aria-live="polite" aria-atomic="true">{items.find((i) => i.id.startsWith('l:'))?.text ?? ''}</p>
    </section>
  )
}
