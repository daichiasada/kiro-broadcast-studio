// Test helper: the boxes of every decoration module, so a pairwise overlap test cannot leave one out.
// Not imported by the app, so it is not part of the bundle. allBoxes.test.ts fails when a town module that
// exports a `*Boxes` function is missing from DECORATION_SOURCES.
import type { Box } from './layout'
import { facadeItems } from './facades'
import { flagBoxes } from './flags'
import { floorBoxes } from './floors'
import { gardenBoxes } from './garden'
import { groundBoxes } from './ground'
import { homeExteriorBoxes } from './homeexterior'
import { INTERIOR_PROPS, interiorWindow } from './interiors'
import { libraryBoxes } from './library'
import { lineBoxes } from './lines'
import { lobbyBoxes } from './lobby'
import { parkBoxes } from './park'
import { parkExtraBoxes } from './parkextra'
import { plantBoxes } from './plants'
import { posterBoxes } from './posters'
import { roadTextureBoxes } from './roadtexture'
import { roomDetailBoxes } from './roomdetail'
import { roofBoxes, skyBoxes } from './roofs'
import { rooftopBoxes } from './rooftop'
import { sceneryBoxes } from './scenery'
import { skyExtraBoxes } from './skyextras'
import { shopBoxes } from './shops'
import { signageBoxes } from './signage'
import { signDetailBoxes } from './signdetail'
import { streetBoxes } from './street'
import { streetsideBoxes } from './streetside'
import { towerSkyBoxes } from './towersky'
import { tilePropBoxes } from './tileprops'
import { textureBoxes } from './texture'

export type NamedBox = { id: string; box: Box }

const interiorBoxes = (): NamedBox[] =>
  (['agency', 'production'] as const).flatMap((k) => [{ id: `${k}-window`, box: interiorWindow(k) }, ...INTERIOR_PROPS[k].map((p, i) => ({ id: `${k}-prop${i}`, box: p.box }))])

/** Source name to box list. Keys match the module that owns the boxes. */
export const DECORATION_SOURCES: Record<string, () => NamedBox[]> = {
  facades: () => facadeItems().map((f) => ({ id: f.id, box: f.box })),
  flags: flagBoxes,
  floors: floorBoxes,
  garden: gardenBoxes,
  ground: groundBoxes,
  homeexterior: homeExteriorBoxes,
  interiors: interiorBoxes,
  library: libraryBoxes,
  lines: lineBoxes,
  lobby: lobbyBoxes,
  park: parkBoxes,
  parkextra: parkExtraBoxes,
  plants: plantBoxes,
  posters: posterBoxes,
  roofs: roofBoxes,
  roadtexture: roadTextureBoxes,
  roomdetail: roomDetailBoxes,
  rooftop: rooftopBoxes,
  scenery: sceneryBoxes,
  shops: shopBoxes,
  signage: signageBoxes,
  signdetail: signDetailBoxes,
  sky: skyBoxes,
  skyextras: skyExtraBoxes,
  street: streetBoxes,
  streetside: streetsideBoxes,
  tileprops: tilePropBoxes,
  texture: textureBoxes,
  towersky: towerSkyBoxes,
}

/** All decoration boxes with ids prefixed by their source. Pass the source names to leave out (normally the module under test). */
export function allDecorationBoxes(except: string[] = []): NamedBox[] {
  return Object.entries(DECORATION_SOURCES)
    .filter(([name]) => !except.includes(name))
    .flatMap(([name, fn]) => fn().map((b) => ({ id: `${name}:${b.id}`, box: b.box })))
}
