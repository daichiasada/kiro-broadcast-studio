// The big clouds of TownSky.tsx (decoration only). The Engineer Kiro stands on the middle one.
import type { SkyCloud } from './roofs'

/** The five ellipses of the big clouds: three make the middle cloud, the other two stand alone. */
export const MAIN_CLOUDS: SkyCloud[] = [
  { cx: 600, cy: 104, rx: 120, ry: 18 },
  { cx: 545, cy: 94, rx: 50, ry: 20 },
  { cx: 665, cy: 94, rx: 56, ry: 20 },
  { cx: 1010, cy: 44, rx: 80, ry: 15 },
  { cx: 190, cy: 60, rx: 76, ry: 15 },
]
