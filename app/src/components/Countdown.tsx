import { formatTime } from '../programs'
import { useNow } from '../useNow'

/** m:ss until `at`. Shows "soon" before the time is known. */
export function Countdown({ at }: { at: number | null }) {
  const now = useNow()
  return <>{at ? formatTime(Math.max(0, (at - now) / 1000)) : 'soon'}</>
}
