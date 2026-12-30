// Test helper: the boxes of every decoration module, so a pairwise overlap test cannot leave one out.
// Not imported by the app, so it is not part of the bundle. allBoxes.test.ts fails when a town module that
// exports a `*Boxes` function is missing from DECORATION_SOURCES.
import type { Box } from './layout'
import { facadeItems } from './facades'
import { homeBoxes, homeDetailBoxes } from './homes'
import { INTERIOR_PROPS, interiorWindow } from './interiors'
import { lobbyBoxes, wallClockBoxes } from './lobby'
import { parkBoxes } from './park'
import { plantBoxes } from './plants'
import { roofBoxes, skyBoxes } from './roofs'
import { sceneryBoxes } from './scenery'
import { streetBoxes } from './street'
import { towerSkyBoxes } from './towersky'

export type NamedBox = { id: string; box: Box }

const interiorBoxes = (): NamedBox[] =>
  (['agency', 'production'] as const).flatMap((k) => [{ id: `${k}-window`, box: interiorWindow(k) }, ...INTERIOR_PROPS[k].map((p, i) => ({ id: `${k}-prop${i}`, box: p.box }))])

/** Source name to box list. Keys match the module that owns the boxes. */
export const DECORATION_SOURCES: Record<string, () => NamedBox[]> = {
  facades: () => facadeItems().map((f) => ({ id: f.id, box: f.box })),
  homedetail: homeDetailBoxes,
  homes: homeBoxes,
  interiors: interiorBoxes,
  lobby: lobbyBoxes,
  park: parkBoxes,
  plants: plantBoxes,
  roofs: roofBoxes,
  scenery: sceneryBoxes,
  sky: skyBoxes,
  street: streetBoxes,
  towersky: towerSkyBoxes,
  wallclock: wallClockBoxes,
}

/** All decoration boxes with ids prefixed by their source. Pass the source names to leave out (normally the module under test). */
export function allDecorationBoxes(except: string[] = []): NamedBox[] {
  return Object.entries(DECORATION_SOURCES)
    .filter(([name]) => !except.includes(name))
    .flatMap(([name, fn]) => fn().map((b) => ({ id: `${name}:${b.id}`, box: b.box })))
}
