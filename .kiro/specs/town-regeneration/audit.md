# Town map audit (issue #74)

Date of audit: against `main` at a472c07. Method: screenshots of the running app (desktop 1440x900 and phone 390x844, both at 2x, with zoomed clips of sky, street, left half, right half and park, plus the three cutaway views), then a read of every `app/src/components/Town*.tsx` and `app/src/town/*.ts`. Screenshots live outside the repo in `.work/audit74/`.

日本語要約: 約40回の追加で、歩道の植木・ベンチ・ゴミ箱などが過密になり、各部屋の小物は用途と合わず、線の太さ・角丸・彩度もバラバラです。見た目と構造を一度に作り直す方針です。決定は下表の「Decision」列にまとめています。

## 1. Whole-map findings

| # | Defect | Where | Decision |
|---|--------|-------|----------|
| M1 | Pavement and ground margins are over-strewn: repeated flower planter rows (same 6-dot bed, 8+ copies), bunting, benches, bins, green capsule hedges that float in road margins with no wall or kerb to sit against. | Ground around agency, production and homes; `town/plants.ts` BEDS/HEDGES, `town/shops.ts` (door beds), `town/garden.ts` hedges, `town/streetside.ts`, `town/ground.ts` | Remove all capsule hedges and all but 1 planter row per building; keep trees on the street line only. Cap street furniture at 6 items in total (2 lamps per street side, 2 benches, 1 bin per cluster). |
| M2 | Three detail systems for ground texture draw over each other: `TownGroundDetails` (tufts, slabs, gravel), `TownRoadTexture` (cracks, grates, paint), `TownTexture` (window glass, brick, shade). Results read as noise at 1x. | `TownGroundDetails.tsx`, `TownRoadTexture.tsx`, `TownTexture.tsx`, `TownStreet.tsx` | Merge into one `TownGround` layer: flat ground, one kerb line, one road with lane marks, 2 crosswalks. Drop cracks, grates, puddles, gravel, tufts. |
| M3 | Three sign modules and a poster module overlap in purpose: `TownSignage` (rooftop signs, dishes), `TownSignDetail` (bolts, clips, plates, stickers), `TownPosters` (cork boards, clocks, posters). Cork boards stick to the street side of the station facade (visible beside 3F and 2F). | `TownSignage.tsx`, `TownSignDetail.tsx`, `TownPosters.tsx` | Merge to one `TownSigns` layer holding only building name signs, the cutaway label cards and the ON AIR lamp. Remove cork boards, wall clocks and street posters. |
| M4 | Plants are drawn by four modules: `TownPlants`, `TownGarden` (ivy, door planters, hedges, front gardens), `TownShops` (door beds), `TownRooftop` (planters), plus tree list in `layout.ts`. | those files | One `TownPlants` module: trees (existing TREES), one potted plant per entrance, one rooftop planter on the station. Remove ivy strings (the green bead lines on every outer wall). |
| M5 | Mixed stroke widths: 1, 1.5, 2, 3, 5, 8 and FLOOR_STROKE 1 appear in the same view. Radii 2, 3, 4, 5, 6, 10 and capsule radii (min(w,h)/2.5). Outline colour `#4b5563` is dark on pale pastel fills but props with `#1f2937` outlines sit beside them. | all modules; `PALETTE.outline` vs `floors`, `roomDetail` | One stroke (2 units), one radius (4 units, building shells 10), one outline colour (`PALETTE.outline`). See art-direction.md. |
| M6 | Saturation clash: pastel fills (`building`, `ground`, `sky`) sit next to pure saturated colours (`#3b82f6`, `#ef4444`, `#22c55e`, `#facc15`, `#a855f7`, `#ec4899`, `#f97316`) in `library.spines`, `library.glow`, `roomDetail.books`, `scenery.flowers`, `plants.blooms`. | `palette.ts` | Replace by a reduced set (see art-direction.md section 2). Bookshelf spines use 4 muted tones. |
| M7 | Roof and rooftop clutter: `TownRoofs` (AC units, pipes, dishes, solar panel, grill-like dome) on agency and production, `TownRooftop` (planter, panels, birds) on the station, `TownSkyExtras`/`TownSkyDetails` in the sky. Roof props on the agency/production (grey boxes, solar panel, dome) are unreadable at 1x. | `TownRoofs.tsx`, `TownRooftop.tsx` | Keep one dish and one vent per roof at most. Remove solar panel, dome, birds. |
| M8 | Duplicate scenery in the street ends: crosswalks drawn by both `TownScenery` and `TownRoadTexture`; lamps by `TownScenery`, `TownStreet`, `TownStreetside`; flags by `TownFlags` (4 colours) and bunting. | scenery/street/streetside/flags | One owner per item (see module table). Remove the bunting over the park and the street flags. |
| M9 | Scale mismatch: Kiros are 90 units tall at KIRO_SCALE 0.6 (about 54 drawn units), but props such as the cooler (18x42), lamp (12x54) and bin (14x18) are close to or larger than the Kiro in places, while desks (56x30) are shorter than a Kiro's waist. The agency water cooler is as tall as the Kiro's head. | `town/floors.ts`, `town/interiors.ts`, `town/roomdetail.ts` | Props sized from the Kiro: desk top at 40% of Kiro height (about 22), monitor 14 tall, sofa 60% of Kiro height. Table in art-direction.md. |
| M10 | Phone: the map is 780 px wide and pans inside the 366 px pane. The first view clips the station mid-building at both edges (`phone-town.png`: left road and the right road are cut, tower sign is half-hidden), the sky title text is cut to "is world runs on", and the sticky status strip (`StatusStrip`, `sticky top-0`) covers the sky title when scrolling. | `App.tsx` lines about 137-143 (pan centering), `StatusStrip.tsx` (sticky), `Town.tsx` MIN_TOWN_PX | Out of scope for decoration, but the new layout must (a) put the sky title inside the pan-centered window, (b) keep the station 1F-3F plus both side roads inside the first 366 px view window, (c) make the status strip non-sticky or give the town `scroll-margin-top`. Handled in the layout feature, not the cleanup branch. |

## 2. Station building (kiro-world-station)

| # | Defect | Where | Decision |
|---|--------|-------|----------|
| S1 | The station header bar carries 2 round knobs, 3 lamps, a vent, a speaker and a pink dot next to the title "Kiro World Station". They read as noise and are drawn again when cutaway is open (3 lamps, vent, speaker only). | `TownBuildings.tsx` header, `TownSignDetail.tsx` | Header = title plate only. Remove knobs, lamps, vent, speaker. |
| S2 | 3F: two empty beige rack bars (CM shelf and program shelf) show even at count 0. They look like unfinished desks. A squiggle cable line floats between them. A loose beige crate (pinboard 52x34) sits mid-wall without a wall. | `Town.tsx` `Rack`, `town/layout.ts` CM_SHELF/PROGRAM_SHELF, `town/floors.ts` station3 `cable`, `pinboard` | Racks are drawn as real shelving units (frame with visible empty slots) so an empty shelf still looks right. Remove floating cable lines. Pinboard becomes one planning board on the wall above the CM shelf. |
| S3 | 2F is a living room (purple sofa, standing lamp, bookshelves, cooler) but 2F is the Integration Gateway. A second bookshelf, a picture and a pinboard repeat the 3F pattern. A black server-like box (right) has no label. | `town/lobby.ts`, `town/roomdetail.ts`, `town/floors.ts` station2, `BREAK_CORNER` | 2F becomes a gateway lobby: reception counter, break corner (sofa, small table, coffee machine), one gateway door sign. Remove the second bookshelf and the unlabeled server box. |
| S4 | 1F (master room) has a monitor wall and desk, but also a lamp, a cooler, a plant, a picture, a pinboard and a door with an awning inside the room. The awning belongs on the street facade. | `TownLobby.tsx`, `town/lobby.ts`, `TownFacades.tsx` | 1F = monitor wall plus console desk plus ON AIR lamp. Door with awning moves to the outside of the shell. |
| S5 | Floating items: crates, pictures and wall clocks hang without a wall line; the 1F frame (picture with a mountain) is in mid-air beside the Kiro. | `floors.ts`, `roomdetail.ts` | Every wall item must sit on a drawn wall band (rule in art-direction.md section 6). |
| S6 | Outer street side of the station is hung with clocks, cork boards, star signs, chart posters, flags at three heights (purple chart tab, red chart tab, yellow star, yellow flag). | `TownPosters.tsx`, `TownFlags.tsx` | Remove all. |

## 3. Ad agency and production company

| # | Defect | Where | Decision |
|---|--------|-------|----------|
| A1 | The two interiors are near duplicates: same blue window, same desk 56x30, same water cooler and bin and lamp, same pinboard, arched side windows both sides, ivy, plants. Neither says "studio" or "editing suite". | `town/interiors.ts`, `town/floors.ts` agency/production, `TownFacades.tsx`, `TownTexture.tsx`, `TownRoomDetail.tsx` | Agency = drafting table, mood board, camera on tripod, monitors, sketch rack. Production = editing bay with two timeline monitors on a console, camera rig, tape and reel racks. No shared furniture other than a door. |
| A2 | Interior window is one flat light blue pane; the room has no floor line, so items float in blue. | `TownBuildings.tsx` interior window (`PALETTE.window`) | Draw a back wall and a floor band in a warm neutral. |
| A3 | Facade has arched windows on both sides with tiny flower boxes and ivy. They read as a house, not an office/studio. | `TownFacades.tsx`, `town/facades.ts`, `TownGarden.tsx` | Replace by a ribbon of 3 square windows and one awning over the door. |
| A4 | Roof clutter (grey boxes, solar, dome), two planter rows above and below the agency, one planter row below production, cork boards, flags. | `TownRoofs.tsx`, `TownPlants.tsx`, `TownPosters.tsx`, `TownFlags.tsx` | Remove (see M1, M3, M7). |
| A5 | Price of detail: both buildings carry about 40 shapes each outside the window, and the cutaway label card ("Creative Studio / Layer: Business") overlaps the top of the interior when zoomed. | `labelCard` in `layout.ts`, `CUTAWAY_VIEW` | Keep the label card, move the interior contents below it by design (reserve 56 units top band). |

## 4. Homes

| # | Defect | Where | Decision |
|---|--------|-------|----------|
| H1 | A home has a tiny STANDBY strip as its TV. There is no visible TV, living room, sofa or lamp. A Kiro stands in the window. | `TownBuildings.tsx` `TownHouses`, `TvState`, `town/homeexterior.ts` | Redraw each home as a cutaway living room: window frame, TV on a stand facing the viewer-side wall, sofa, lamp. The TV screen shows the STANDBY or ON AIR state (keep `tvGlow`, keep visible text state). Kiro sits on or beside the sofa. |
| H2 | Home exterior: antenna (grey pole) plus chimney plus smoke puffs plus door mat plus planter box plus nameplate plus window box plus ivy, on each of 3 houses. | `TownHomeExterior.tsx`, `town/homeexterior.ts` | Keep roof, chimney (no smoke), one antenna. Remove mat, planter box, nameplate dots, smoke, ivy. |
| H3 | The "Homes" label sits on the same row as 2 benches and 2 bins, so the label looks like part of a bus stop group. | `TownScenery.tsx`, `TownStreetside.tsx` | Remove the benches and bins around the label. |

## 5. Park

| # | Defect | Where | Decision |
|---|--------|-------|----------|
| P1 | Park has pond, bridge, 2 lily pads clusters, reeds, fountain, picnic blanket, sand path, 3 stumps, signposts, paw prints, 4 trees, 3 shrubs, 6 hedge capsules, a swing frame on the left, benches, bins, bus shelter, mailbox, banner, bunting. Two ponds' worth of detail but no clear focus. | `TownPark.tsx`, `TownParkExtra.tsx`, `town/park.ts`, `town/parkextra.ts` | Keep pond with bridge, fountain removed, 5 trees, 2 benches, 1 path. Remove paw prints, stumps, signposts, picnic blanket, swing posts, hedges, banner, bunting. |
| P2 | The sand path ends in the middle of the grass and does not connect to the street. | `parkextra.ts` path | Path runs from the street-side kerb to the bridge. |
| P3 | Bus shelter and blue mailbox float above the park, not attached to the street. | `TownStreet.tsx`, `streetside.ts` | Remove the bus shelter and the mailbox. |

## 6. Sky and services

| # | Defect | Where | Decision |
|---|--------|-------|----------|
| K1 | The service tile row (7 tiles at about y 180) is overlapped by server racks, antennas and the tower base props. The server racks (grey boxes with green dots) appear to hang on top of the first, third and sixth tiles. | `TownTileProps.tsx`, `town/tileprops.ts`, `TownSkyExtras.tsx` | Remove the tile props and the antennas. Tiles stand alone; ground is flat behind them. |
| K2 | Sky has balloon, 4 birds, 2 contrails, 7 clouds of 3 sizes, hills, skyline silhouette, sun. Cloud outlines are heavy. | `TownSky.tsx`, `TownSkyExtras.tsx`, `town/towersky.ts` | Keep sun, 4 clouds (no outline stroke), hills. Remove balloon, birds, contrails, skyline. |
| K3 | The tower Kiro (hard hat, spanner) stands in front of white clouds with the tower pole behind it; tower bracing, insulators and the lamp add 20+ shapes. | `RadioTower.tsx`, `towersky.ts` | Keep the tower lattice and the red top lamp. Remove insulators. |

## 7. Street

| # | Defect | Where | Decision |
|---|--------|-------|----------|
| T1 | Bottom street has arrows, manhole covers, cracks, a puddle, a ramp, paint, a double crosswalk plus a kerb strip with 40 tiny bollards (white capsules with a red band) and pavers. The bollards read as a fence of dashes. | `roadtexture.ts`, `streetside.ts`, `ground.ts` | One dashed centre line, 2 crosswalks, one kerb line. Remove bollards, manholes, puddle, arrows, cracks. |
| T2 | Side roads carry cracks, arrows, double dashes, lamps, trees and crosswalks with different dash patterns. | same | One lane pattern. Trees only on the park side of the east road and the agency side of the west road. |
| T3 | Utility poles and wires (`TownLines`) span nothing; the pipe run is a grey line along a wall. | `TownLines.tsx`, `lines.ts` | Remove. |

## 8. Duplicates and overlaps in code

- `TownPlants` + `TownGarden` + `TownShops` + `TownRooftop` share `drawPlant`; four data files for one kind of thing.
- `TownSignage` + `TownSignDetail` + `TownPosters`: three files for signs.
- `TownLines` + `TownTexture` + `TownRoadTexture` + `TownGroundDetails` + `TownStreetside` + `TownStreet`: six ground-level layers.
- `TownInteriors` + `TownFloors` + `TownLibrary` + `TownRoomDetail` + `TownLobby`: five interior layers, with overlapping rooms (cooler/bin/lamp repeat in four).
- `TownParkExtra` + `TownPark`, `TownSkyExtras` + `TownSky` + `towersky.ts`.
- `allBoxes.testkit.ts` must collect the survivors only; box tests for removed modules go with them.

## 9. Module table: keep, merge or remove

Cleanup branch removal target = every row with Remove or Merge-into.

| Module (component, data) | Lines | Decision | Target |
|--------------------------|-------|----------|--------|
| `Town.tsx` | 291 | Keep | Shrinks to composition of about 10 layers. |
| `townShapes.tsx` | n/a | Keep | Helpers R/C/P/G/L/E. |
| `TownBuildings.tsx` + `layout.ts` | 239 + 223 | Keep, rework | Shell, hit areas, houses redrawn. Do not change KIRO_HIT, KIRO_SPOT, VISIT_SPOT, DOORS, floor plates. |
| `TownSky.tsx` (ServiceTiles, SkyBackdrop) | 61 | Keep, simplify | Tiles unchanged in size and text. |
| `RadioTower.tsx` | n/a | Keep | Remove insulators. |
| `TownScenery.tsx` / `scenery.ts` | 51 / 52 | Keep, shrink | Becomes the one owner of lamps, trees, crosswalks. |
| `TownStreet.tsx` / `street.ts` | 51 / 55 | Merge into TownGround | Bus shelter, mailbox removed. |
| `TownRoadTexture.tsx` / `roadtexture.ts` | 33 / 89 | Remove | Merged into TownGround (lane marks only). |
| `TownGroundDetails.tsx` / `ground.ts` | 30 / 81 | Remove | Tufts, slabs, gravel gone. |
| `TownTexture.tsx` / `texture.ts` | 70 / 70 | Remove | Window glass and brick lines dropped. |
| `TownStreetside.tsx` / `streetside.ts` | 35 / 29 | Remove | Hydrant, mailbox, bollards, paw, covers, puddle, ramp. |
| `TownLines.tsx` / `lines.ts` | 15 / 105 | Remove | Poles, wires, pipes. |
| `TownPlants.tsx` / `plants.ts` | 53 / 62 | Keep, shrink | Single plant owner. |
| `TownGarden.tsx` / `garden.ts` | 23 / 57 | Remove | Merge the door planters into TownPlants. Ivy and hedges gone. |
| `TownShops.tsx` / `shops.ts` | 31 / 38 | Remove | Door beds and sign plates. |
| `TownHomeExterior.tsx` / `homeexterior.ts` | 25 / 33 | Remove | Roof, chimney and antenna kept in TownBuildings. |
| `TownSignage.tsx` / `signage.ts` | 53 / 53 | Keep, shrink | Single sign owner (rename TownSigns in the build branch). |
| `TownSignDetail.tsx` / `signdetail.ts` | 46 / 85 | Remove | Merged into Signage (title plate only). |
| `TownPosters.tsx` / `posters.ts` | 56 / 72 | Remove | Cork boards, clocks, posters. |
| `TownFlags.tsx` / `flags.ts` | 42 / 57 | Remove | Flags, bunting, banner. |
| `TownRoofs.tsx` / `roofs.ts` | 79 / 72 | Keep, shrink | One dish and one vent. |
| `TownRooftop.tsx` / `rooftop.ts` | 56 / 20 | Remove | Merged into Roofs (one planter on the station). |
| `TownSkyExtras.tsx` / `skyextras.ts` | 24 / 58 | Remove | Balloon, birds, contrails. |
| `towersky.ts` | 71 | Keep, shrink | Hills only. Skyline removed. |
| `TownTileProps.tsx` / `tileprops.ts` | 54 / 70 | Remove | Server racks and antennas over the tiles. |
| `TownPark.tsx` / `park.ts` | 51 / 75 | Keep, shrink | Pond, bridge, trees, path. |
| `TownParkExtra.tsx` / `parkextra.ts` | 55 / 62 | Remove | Path moves to TownPark. |
| `TownFacades.tsx` / `facades.ts` | 79 / 69 | Keep, rework | Windows ribbon, door and awning only. |
| `TownInteriors.tsx` / `interiors.ts` | 58 / 31 | Keep, rework | Becomes the agency and production room set. |
| `TownFloors.tsx` / `floors.ts` | 71 / 38 | Remove | Generic cooler/bin/lamp/cable items. |
| `TownLibrary.tsx` / `library.ts` | 41 / 25 | Remove | Shelves become part of room sets. |
| `TownRoomDetail.tsx` / `roomdetail.ts` | 93 / 40 | Remove | Rugs, pictures, window sill. Merged into room sets. |
| `TownLobby.tsx` / `lobby.ts` | 33 / 29 | Keep, rework | Gateway (2F) lobby and master room (1F). |
| `palette.ts` | 80 | Keep, trim | Drop keys of removed modules; add keys in art-direction.md. |
| `signal.ts`, `status.ts`, `contrast.ts` | n/a | Keep | Behaviour, not decoration. |

### Removal target list for the cleanup branch

Delete components and data (and their tests): `TownRoadTexture`, `TownGroundDetails`, `TownTexture`, `TownStreetside`, `TownLines`, `TownGarden`, `TownShops`, `TownHomeExterior`, `TownSignDetail`, `TownPosters`, `TownFlags`, `TownRooftop`, `TownSkyExtras`, `TownTileProps`, `TownParkExtra`, `TownFloors`, `TownLibrary`, `TownRoomDetail` and the matching `roadtexture`, `ground`, `texture`, `streetside`, `lines`, `garden`, `shops`, `homeexterior`, `signdetail`, `posters`, `flags`, `rooftop`, `skyextras`, `tileprops`, `parkextra`, `floors`, `library`, `roomdetail`. Remove their palette keys and their entries in `allBoxes.testkit.ts` and `Town.tsx`. Keep the behaviour data (`layout.ts`, `signal.ts`, `status.ts`, `contrast.ts`).
Expect about 1,400 lines of source and 1,000 lines of tests gone and a smaller bundle (the 35 kB limit is not to be raised further).

## After the cleanup branch (factory/74-town-cleanup)

Measured with `npm run check`: all `dist/assets/*.js` summed with gzip -9 is 175,040 bytes (176,194 before this branch, baseline 163,553 before task 3i.4). The main chunk is 146.85 kB gzip. The R16.29 limit is now +21,500 bytes over the baseline (185,053 bytes in total), down from 198,553. The spec files and `bundle.test.ts` carry the new number.

Done in this branch: 15 unused top-level `PALETTE` groups and 47 unused nested colours removed; `roomdetail.ts` folded into `homes.ts` (tests now in `homedetail.test.ts`, component renamed `TownHomeDetail`); unused `skyBubbleBox` removed; the station dish is drawn as a bowl on a stem and base sitting on the roof edge; the three trees standing in the west and east roads are removed from `TREES`; a wall clock hangs on the empty right side of the 3F wall (`WALL_CLOCK` in `lobby.ts`, checked by the no-overlap tests).

### Remaining weak points

Fresh screenshots are in `.work/after-f` (not committed).

- Phone: the map is still 780 px wide in a 366 px pane (M10). Fixed in the next branch (`factory/74-phone-cutaway`).
- 3F is still the plainest floor: two shelf bars, one board and one clock. The shelves read as empty beige benches when no tape is on them.
- The 2F gateway floor has large empty floor space between the sofa and the bench.
- The homes are small: the shelf and frame on the back wall are hard to read at desktop size.
- The park has few props (pond, bridge, benches, trees) and the path ends at the left edge of the park without a destination.
- Test files still pin many `export`s that only tests use (`homeBoxes`, `parkBoxes` and similar); they are kept on purpose as test hooks.

## After the phone cutaway branch (factory/74-phone-cutaway)

Measured at 390 x 844 with Playwright (`.work/measure74.mjs`, screenshots in `.work/after-g`): `document.documentElement.scrollWidth` is 390 in the closed town and in all three cutaways. With a cutaway open the pan pane no longer scrolls sideways (`overflow-x: hidden`) and the svg is only as wide as the text needs (`cutawayMinPx`): 366 px (the pane) for agency and production, 428 px for the station, centred on the building. The agency and production buildings span x 39 to 259, the station x 67 to 323, all inside the pane (x 12 to 378). Map text in the cutaways is 16.5 px (agency, production) and 11 px (station).

Remaining weak points after this branch:
- The station cutaway crops about 31 px of road on each side, the building itself is whole. A narrower pane than 366 px would need a smaller text size or a pan.
- In the closed phone view the pan still starts centred on the station, so the sky title reads "is world runs on" and the first and last service tiles are cut. The tiles and title are reachable by panning.
- The bottom sheet of an open cutaway covers the lower part of the map on a phone (1F of the station). The map is not scrollable under it.
- The status strip stays sticky by design (R16.21). The pan area has `scroll-mt-16` so scrollIntoView does not hide the map under it.
