// Alive behaviour (R15.9 to R15.14): blinks, one habit at a time, and one ambient bubble at a time.
// Visual only (R15.17): it reads Kiro state and bubbles, and never writes them anywhere.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { KIROS, type KiroState } from './catalog'
import type { HabitId } from './persona'
import {
  AMBIENT_SHOW_MS, BLINK_HOLD_MS, HABIT_MS, HABIT_STEP_MS,
  nextAmbientMs, nextBlinkMs, nextHabitMs, pickAmbient, type AmbientBubble,
} from './ambient'

export interface HabitPlay { slug: string; id: HabitId; t: number }

/** A list of pending timeouts. Fired ones leave the list, so it does not grow while the page stays open. */
function timerList() {
  const ids = new Set<number>()
  return {
    later(ms: number, fn: () => void) {
      const id = window.setTimeout(() => {
        ids.delete(id)
        fn()
      }, ms)
      ids.add(id)
    },
    clear() {
      ids.forEach(clearTimeout)
      ids.clear()
    },
  }
}

interface Input {
  ready: boolean
  states: Record<string, KiroState>
  bubbles: Record<string, string>
  quiet: boolean
  reducedMotion: boolean
}

export function useAlive({ ready, states, bubbles, quiet, reducedMotion }: Input) {
  const [blinking, setBlinking] = useState<Record<string, boolean>>({})
  const [habit, setHabit] = useState<HabitPlay | null>(null)
  const [ambient, setAmbient] = useState<AmbientBubble | null>(null)
  // The timers read the latest values through refs, so they do not restart on every render.
  const live = useRef({ states, bubbles, quiet })
  const ambientRef = useRef<AmbientBubble | null>(null)
  useLayoutEffect(() => {
    live.current = { states, bubbles, quiet }
    ambientRef.current = ambient
  })

  // Blinks: each Kiro has its own timer chain. Not in the happy state, not with reduced motion.
  useEffect(() => {
    if (!ready || reducedMotion) return
    const timers = timerList()
    const loop = (slug: string) => {
      timers.later(nextBlinkMs(Math.random), () => {
        if (live.current.states[slug] !== 'happy') {
          setBlinking((b) => ({ ...b, [slug]: true }))
          timers.later(BLINK_HOLD_MS, () => setBlinking((b) => ({ ...b, [slug]: false })))
        }
        loop(slug)
      })
    }
    for (const k of KIROS) loop(k.slug)
    return () => {
      timers.clear()
      setBlinking({})
    }
  }, [ready, reducedMotion])

  // Habits: one at a time in the whole world, only an idle Kiro, never during breaking news.
  useEffect(() => {
    if (!ready || reducedMotion) return
    const timers = timerList()
    const schedule = () => {
      timers.later(nextHabitMs(Math.random), () => {
        const { states: st, quiet: q } = live.current
        const idle = KIROS.filter((k) => st[k.slug] === 'idle')
        if (q || idle.length === 0) return schedule()
        const k = idle[Math.floor(Math.random() * idle.length)]
        let step = 0
        const tick = () => {
          step += 1
          const cur = live.current
          if (step * HABIT_STEP_MS >= HABIT_MS || cur.quiet || cur.states[k.slug] !== 'idle') {
            setHabit(null)
            return schedule()
          }
          setHabit({ slug: k.slug, id: k.persona.habit, t: (step * HABIT_STEP_MS) / HABIT_MS })
          timers.later(HABIT_STEP_MS, tick)
        }
        tick()
      })
    }
    schedule()
    return () => {
      timers.clear()
      setHabit(null)
    }
  }, [ready, reducedMotion])

  // Ambient small talk: runs with reduced motion too, because it is text.
  useEffect(() => {
    if (!ready) return
    const timers = timerList()
    const lastLine: Record<string, string> = {}
    const schedule = () => {
      timers.later(nextAmbientMs(Math.random), () => {
        const pick = pickAmbient(
          {
            kiros: KIROS.map((k) => ({ slug: k.slug, smallTalk: k.persona.smallTalk })),
            ...live.current,
            current: ambientRef.current,
            lastLine,
          },
          Math.random,
        )
        if (!pick) return schedule()
        lastLine[pick.slug] = pick.line
        setAmbient(pick)
        timers.later(AMBIENT_SHOW_MS, () => {
          setAmbient(null)
          schedule() // the next gap counts from the end of this bubble
        })
      })
    }
    schedule()
    return () => {
      timers.clear()
      setAmbient(null)
    }
  }, [ready])

  // Breaking news removes an ambient bubble at once; an event bubble on the same Kiro replaces it (R15.12, R15.13).
  // The bubble is dropped for good (React's "adjust state while rendering" pattern), so it cannot come back
  // when the event bubble ends. The 5 s timer above still runs and starts the next gap.
  const suppressed = ambient !== null && (quiet || !!bubbles[ambient.slug])
  if (suppressed) setAmbient(null)

  return { blinking, habit, ambient: suppressed ? null : ambient }
}
