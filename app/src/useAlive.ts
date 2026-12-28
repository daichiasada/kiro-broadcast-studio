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
    const timers: number[] = []
    const loop = (slug: string) => {
      timers.push(
        window.setTimeout(() => {
          if (live.current.states[slug] !== 'happy') {
            setBlinking((b) => ({ ...b, [slug]: true }))
            timers.push(window.setTimeout(() => setBlinking((b) => ({ ...b, [slug]: false })), BLINK_HOLD_MS))
          }
          loop(slug)
        }, nextBlinkMs(Math.random)),
      )
    }
    for (const k of KIROS) loop(k.slug)
    return () => {
      timers.forEach(clearTimeout)
      setBlinking({})
    }
  }, [ready, reducedMotion])

  // Habits: one at a time in the whole world, only an idle Kiro, never during breaking news.
  useEffect(() => {
    if (!ready || reducedMotion) return
    const timers: number[] = []
    const schedule = () => {
      timers.push(
        window.setTimeout(() => {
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
            timers.push(window.setTimeout(tick, HABIT_STEP_MS))
          }
          tick()
        }, nextHabitMs(Math.random)),
      )
    }
    schedule()
    return () => {
      timers.forEach(clearTimeout)
      setHabit(null)
    }
  }, [ready, reducedMotion])

  // Ambient small talk: runs with reduced motion too, because it is text.
  useEffect(() => {
    if (!ready) return
    const timers: number[] = []
    const lastLine: Record<string, string> = {}
    const schedule = () => {
      timers.push(
        window.setTimeout(() => {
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
          timers.push(
            window.setTimeout(() => {
              setAmbient(null)
              schedule() // the next gap counts from the end of this bubble
            }, AMBIENT_SHOW_MS),
          )
        }, nextAmbientMs(Math.random)),
      )
    }
    schedule()
    return () => {
      timers.forEach(clearTimeout)
      setAmbient(null)
    }
  }, [ready])

  // Breaking news removes an ambient bubble at once; an event bubble on the same Kiro replaces it (R15.12, R15.13).
  // Derived while rendering. The timer above still clears the stored value after 5 s.
  const shown = ambient && !quiet && !bubbles[ambient.slug] ? ambient : null

  return { blinking, habit, ambient: shown }
}
