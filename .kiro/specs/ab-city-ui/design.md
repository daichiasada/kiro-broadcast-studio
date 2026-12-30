# Design: A/B test and city-sim UI

## Overview
App.tsx keeps owning all state (hooks). It reads the variant once. Variant `a` renders today's tree. Variant `b` renders `<CityShell>` through `React.lazy`, handed the same state and handlers as one typed props object. B reuses `<Town>`, `OnAirDock` and `InfoSheet`; it adds chrome around them.

## Module map
| Path | Role |
|---|---|
| `src/ab/assign.ts` | Pure: `resolveVariant({search, storage, random})`, `hashParity(id)`, `persist`. Keys `kbs.ab.id` (16 hex from `crypto.getRandomValues`) and `kbs.ab.variant`. |
| `src/ab/track.ts` | `track(event, detail?)`. Queue, `fetch` POST `/api/ab` with `Bearer` token (same pattern as `fetchLines` in `useEvents.ts`), `keepalive`, errors swallowed. Timers for `time_bucket` (10, 30, 60, 180 s, visible only). |
| `server/app.mjs` | `POST /api/ab`: bearer check, allowlist validation, body cap, `console.log(JSON.stringify({kbs:"ab",v:1,t,anon,variant,event,...}))`, 204. Tests in `server/app.test.mjs`. |
| `scripts/ab-report.mjs` | CLI plus exported pure functions (`parseLines`, `summarize`, `zTest`). Test file next to the vitest include set. |
| `src/variantB/CityShell.tsx` | Lazy entry. Layout, state for zoom and selection panel. |
| `src/variantB/TopHud.tsx`, `BuildMenu.tsx`, `Minimap.tsx`, `NewsTicker.tsx`, `TooltipCard.tsx`, `ZoomPan.tsx` | Parts. |
| `src/variantB/indicators.ts`, `zoom.ts`, `minimap.ts`, `ticker.ts` | Pure helpers with tests (derive chips, clamp math, coordinate map, ticker items). |
| `src/variantB/theme.ts` | Chrome tokens and `themeVars()`. Adds the Kiro CSS vars (`--k-*`) from `kiro.ts`. |
| `src/variantB/kiro.ts` | `KIRO` palette constants (R8.1). The only place B Kiro hex values live. |
| `src/variantB/city/*` | New CityMap scene: grid and projection helpers, district layout data, building and landmark art, residential TVs, cloud-zone art, Kiro placement. Pure layout helpers have unit tests. |

## Data flow
1. `main`/App: `resolveVariant` runs once, result held in state.
2. Footer switch calls `setVariant` (persist), `track('switch_variant', 'a:b')`, re-renders.
3. UI handlers (select Kiro, select building, run drill, open panel) call `track(...)` besides their existing work. Same call sites in A and B.
4. `track` posts to `/api/ab`. The server logs one line. `ab-report.mjs` reads exported logs.

## Event schema (v1)
`{ anon: 16 hex, variant: "a"|"b", event: enum, detail?: string<=40 [a-z0-9_:-], tbucket?: 10|30|60|180, vw: "s"|"m"|"l" }`.
Server adds `kbs:"ab"`, `v:1`, `t` (ISO). Allowed events: `exposure`, `kiro_click`, `drill_run`, `panel_open`, `building_open`, `switch_variant`, `time_bucket`. Anything else gets 400.

## Privacy
The anonymous id is random and unrelated to the guest email or user id. No IP or user agent is logged by our line. Detail is an enum-like slug, never free text. The id can be cleared by clearing site data.

## Why no migration
Events are append-only log lines read offline by one script. A table would need RLS, grants and a mirrored `/migrations` copy for a short-lived experiment. Logs already exist and cost nothing extra. If the test becomes permanent, a table can be added later.

## Zoom and pan
A wrapper applies CSS `transform: translate() scale()` around `<Town>`, so Town internals stay untouched. `zoom.ts` clamps scale (for example 1 to 3) and translation to the town bounds. Pointer events handle drag and pinch; keyboard handlers on the wrapper. Reduced motion removes transitions. The existing `useLayoutEffect` that reads `data-town-pan` stays valid because the pan element is still present.

## Minimap
Draws boxes from `BUILDING_BOX` and `VIEW` in `src/town/layout.ts`, plus the viewport rectangle from the zoom state. `minimap.ts` maps click coordinates to the view centre.

## Bundle strategy
`React.lazy(() => import('./variantB/CityShell'))` with `Suspense` fallback of the A layout. `bundle.test.ts` splits built `dist/assets/*.js` into the chunk whose name contains the B marker and the rest. The entry set keeps the 163,553 + 21,500 byte limit. The B chunk gets its own cap, set from the measured size plus a small margin.

## City scene strategy (R9)
`CityMap` is a new SVG for the whole-town view. It takes the same props that `<Town>` takes in B today and draws a 2.5D grid of districts (broadcast with the station tower, ad agency, production lot, residential with a TV per home, cloud services as a data-center zone). Each building and Kiro is a real focusable element with the same handlers, labels and test ids as in A, so tooltip, info panel, minimap and tracking keep working. Zoom and pan still wrap the scene (`data-town-pan` stays). For the cutaway, this slice first reused A's interiors (`TownBuildings` rooms) inside a frame in Kiro colours. That decision is superseded by R11.5: B draws its own room boxes (see "Room cutaway as built (R11)"). Motion is CSS only; no timers and no day and night (R9.6).

## Bundle cap raise for B (R9, R7.2)
The city content slice (#192: station with three floors, agency and production, homes with TVs, seven racks, every Kiro, travellers) measured 15,196 bytes gzip for the B chunk, over the old cap of 12,000. Per the owner's 「上限を上げてもYOI」 `B_CHUNK_LIMIT_BYTES` is raised to 16,700 (measured plus about 1.5 kB). The entry cap for A (163,553 + 21,500) is unchanged.

## Cutaway frame and phone polish (#193)
The cutaway keeps A's interiors, which are light. B frames them with dark Kiro surfaces and re-themes the cards of A that sit beside them (On-air dock, info sheet, footer). The Tailwind classes of A's cards are overridden in `city.css` under `.city` (`.city .text-gray-500` and the like), so A files are not edited and A is unchanged. `theme.test.ts` reads those rules and checks every re-themed text colour against every dark surface at 4.5:1.

Rack names are a label strip: plates in three staggered rows in the sky above the cloud district, sorted left to right, joined to their rack by a leader line. The racks stay the keyboard buttons with full `aria-label`s. The station name is a signboard on two posts at the front roof edge. The floor height is 54 map units (was 42) so the floor name sits in the top of its band and Kiros stand below it. Kiros get an invisible circle of 28 map units radius (`data-kiro-hit`), racks a circle of 27, so tap areas are 44 CSS px or more at the smallest map width (800 px). `TownTooltip` treats `data-kiro-hit` like `data-kiro`.

On a phone (under 640 px) the map keeps its smallest legible width (800 px, text 11 CSS px or more) instead of shrinking to the screen width, where text would be about 6 px. It starts scrolled to the station; the minimap shows the whole town and the viewport frame. The build menu is in the normal page flow, so it covers no content. Reduced motion: the ticker, the beacon, the alert lamp, Kiro bobbing and travellers are off (checked in a Playwright audit at 390 px, no running animation).

The B chunk measured 15.7 kB gzip after this slice, under the cap of 16,700 of that time. Later slices raised the cap, see "Final B chunk cap".

## Clouds, B rooms and Kiros inside (#177)
Owner feedback is quoted in requirements.md (R10 to R13). Options and choices:

- Clouds (R10). (a) One isometric cloud deck above the cloud district, racks on it, thin beams down to the station, agency and production. (b) One floating puff per tile, no deck. (c) Ground racks with a steam or cloud overlay. Chosen: (a). It reads as running on clouds, keeps all 7 tiles in one cluster and the AWS Health beacon. (b) spreads 7 hit targets across the sky and adds clutter. (c) does not read as above the city. Beams are `aria-hidden` and decorative.
- Rooms (R11). (a) A flat front-on dollhouse section. (b) An isometric room box with floor, back wall, left wall, door, windows and furniture, in the map projection. (c) An isometric whole-building cutaway with the roof removed. Chosen: (b). It matches the map and looks clearly new, where (a) looks like A. (c) has more detail but a bigger bundle. The station is three stacked room boxes. This supersedes the A-interiors approach in "City scene strategy".
- Kiros inside (R12). (a) Map only, cut-open roofs. (b) Cutaway only. (c) Both. Chosen: (c). The map shows roof-off room windows with the Kiro on the room floor. The cutaway shows the Kiro on the floor at about 0.55 to 0.6 scale. Map scale is measured against room height and recorded here when implemented.
- Bundle. The B chunk is 15.77 kB gzip at baseline (cap 16,700). Rooms and clouds may need more. Per the owner's 「上限を上げてもYOI」, the cap may be raised modestly, with the reason written in `bundle.test.ts` and here. A's entry set does not grow.

Cloud deck as built (R10). `grid.ts` has `CLOUD_DECK` (rect 10.2,0.2 5.6 x 2.6 tiles, lifted 150 map units, above the 96 unit cooling stack), `CLOUD_PUFFS` (bumps of the lumpy edge), `POD_H` and `BEAMS`. The ground racks are gone from `VOLUMES` and `SOLIDS`; the data center hall and cooling stacks stay on the ground as the cable landing, so `isFree` and the Kiro spots are unchanged. `CityClouds.tsx` draws the shadow on the ground, the deck (deep purple underside, violet rim, pale top, all from `kiro.ts`) and the dashed beams. Each service tile is a pod (`Pod` in `CityBuildings.tsx`) on the deck with the same lamp, badge, `role="button"`, `aria-label`, `svc:<id>` selection and 27 unit hit circle as the old rack; the AWS Health lamp keeps `beacon-alert`. The beams are `aria-hidden`, `pointer-events="none"`, dashed with a CSS-only offset animation that is off under `prefers-reduced-motion`. The name plates (`RackNames`) moved up above the deck. The symbol ink on the badge is chosen per state for 4.5:1. The B chunk measured 16.54 kB gzip with the deck, under the 16,700 cap of that time.

Polish and phone width (R13). The map is `CITY_VIEW.w` 976 units wide and `MIN_CITY_PX` is 800, so the scale is 0.82. Measured: the smallest map text (14 units, floor badges, plates, TV chips) is 11.5 px, the labels (16) 13.1 px, the Kiro tap area (2 x 28 units) 45.9 px and the pod tap area (54 units) 44.3 px. Lowering the width is not possible: text of 14 units needs 11 px, so the width is at least 767 px, and the pod tap area needs 44 px, so the width is at least 795 px. Fit-to-width at 390 px would give 5.6 px text. Decision: keep `MIN_CITY_PX` 800 with sideways scroll, pan, zoom and the minimap (R13.1, R13.2), no code change. Fixes from the screenshots: the floor names no longer run over the Kiros, the station shows badges 3F, 2F, 1F in a strip left of each opening (`FLOOR_BADGE_W`, the full name is the `<title>` of the floor); the beams end on the right roof corner of each building and are drawn before the station, so walls, openings and Kiros cover them, with landing dots drawn after the scene (`BeamEnds`); the agency and production are 88 units tall so the name sits between the opening and the roof line; the cutaway title uses the same names as the map ("Ad Agency", "Production Company", "Kiro World Station"); the TV state of each home is a chip under its front window (`HomeChips`), drawn after the scene; the district labels Cloud services, Park and Residential moved off the trees and houses. The cap did not change in this slice; see "Final B chunk cap".

## Decisions taken with defaults
- Split 50/50 by hash parity of the random anonymous id. Default because the issue gave no ratio.
- Logs as the data store, no table. Cheapest and reversible.
- Switch link in the footer, always visible. Lets the owner and testers compare without clearing storage.
- `?ui=` overrides and persists. Makes shared links reproducible.
- B adds no mechanics. The issue asked for the look of a city sim, not its rules.
- Time buckets at 10, 30, 60, 180 s as a simple engagement proxy.
- Report threshold of 100 visitors per variant for the significance warning.
- No new dependencies. Charts, gestures and the ticker are hand written.
- Entry chunk limit unchanged; B gets its own cap. Owner earlier said raising limits is acceptable, so we only do it for B if measured need.
- Kiro colours come from the public kiro.dev design tokens, converted to hex and held in one module. No logo or asset is copied.
Room cutaway as built (R11). `city/rooms.ts` is pure data: `RoomDef` per room (floor `w` x `d` tiles, wall height, theme, furniture `pieces`, `wall` items, Kiro `spots` as floor tile points, `doorSpot`), `cutawayPlan` (the rooms stacked from the top floor down under a roof band, each over a label strip) and `roomSpot`. `room.tsx` draws a room in the iso frame of the map from cuboids and wall plates (floor checker, back wall on gy = 0, left wall on gx = 0, trim, windows with sky, door, boards, screens, ON AIR lamp, desks, shelves with the CM tapes and program reels, sofa, TV with the state word and glow of A, plants, rug, tripod, clapper). `CityCutaway.tsx` lays the rooms out, keeps A's building button (`data-building`, label, `aria-expanded`), `data-cutaway`/`data-floor` labels with `Layer: ...`, the Kiros (scale 0.58, with a 28 unit hit circle) and bubbles, the emergency frame and the deliveries (tape or reel at the desk or carried in at the door, reports on the desks; the carry bob is CSS and off under reduced motion). The building shell and name band use the zone hues; room colours are the `ROOM` set in `kiro.ts`, checked in `city/rooms.test.tsx`. Homes are not openable from the map (as in A, where `TownBuildingId` has no homes), so their living rooms are `CutawayId` entries used by tests and by FEAT-004 for the map windows. The cloud has no room box; its Kiro stays on the deck (FEAT-004). The B chunk measured 21,927 bytes gzip with the cutaway, so `B_CHUNK_LIMIT_BYTES` is raised from 16,700 to 22,200 (measured plus about 270 bytes), reason in `bundle.test.ts`. The A entry set is unchanged.

- The city is a new scene for B only. A is not touched, so A's layout tests and bundle stay as they are.
- Superseded: "Cutaway reuses A's interiors in a Kiro frame". R11.5 forbids it; the cutaway is B's own (`CityCutaway`, `rooms.ts`, `room.tsx`).
- R16.6 and R16.30 of the MVP spec are read as applying to B: no new timers, no day and night.
- Homes are decorative scenery with a TV label, as in A: they are not keyboard stops (A has none either).
- Contrast is enforced by unit tests on token pairs, so a palette edit that breaks 4.5:1 or 3:1 fails `npm run check`.
- Clouds: one cloud deck with racks on it and decorative beams (option a).
- Rooms: B's own isometric room boxes, station as three stacked boxes (option b).
- Kiros: inside rooms on both the map and the cutaway (option c).

Kiros inside rooms as built (R12). On the map every room is seen through an opening cut into the front (+gy) wall of its building: the station floors (glass bands, FLOOR_H raised from 54 to 60), the ad agency, the production company, the data center hall for the cloud Kiro (opened, raised to 76; it stands on the ground under the deck) and a window in each home (home walls HOME_WALL 60, ridge HOME_HEIGHT 78, footprint 1.76 tiles). `grid.ts` holds `APERTURES` (wall line, tile range, heights), `ROOM_BOUNDS` (the opening as a convex map polygon), `standPoint(room, n)` and `insidePoly`. `Opening.tsx` draws the lit back wall, floor strip, lintel and jamb shadows; the Kiros are drawn later on top. The old ground spots (KIRO_SPOT_TILE) are gone. Slots: centre first, then left and right; the infra room puts its two residents at 28% and 72%; more Kiros than 7 wrap with a 4% shift, so every visitor stays inside. Scale measured: a Kiro is 73.1 x 90 units (kiroGhost.ts) plus a 12 unit hop. The wall slopes 0.5, so a figure box of width w needs 0.5w extra height at both corners: need = 1 + 138.5 x scale units. The station band (58 units) allows 0.41, so `CITY_KIRO_SCALE` is 0.4 (was 0.32); the figure is 29 x 36 units. The cutaway keeps 0.58. Hit radius stays 28 units (56 wide, 44 CSS px at MIN_CITY_PX), centred on the figure. Moved decoration that stood in front of openings: agency billboard removed, crates and yard trees shifted. `B_CHUNK_LIMIT_BYTES` 22,200 to 22,600 (measured 22,315). The cutaway infra spots were pulled back from the front edge (gy 2.8 to 2.5) because the test showed the figure box left the room silhouette.

## Final B chunk cap
`B_CHUNK_LIMIT_BYTES` is 22,600 (measured 22,315 after the Kiros-in-rooms slice; it was 12,000, then 16,700, then 22,200 on the way). The owner allowed raising the B cap (「上限を上げてもYOI」); the entry limit for A (163,553 + 21,500) is unchanged. Any earlier sentence in this file about the cap describes the cap of that slice only.

## Review follow-up (v1)
The badge fill on the pod top is only 1.3 to 2.0:1, so the badge has a dark outline (`KIRO.accentDeepest`, 4.8:1 on the pod top) and the test checks that outline at 3:1. The cutaway tap area is tested at 44 CSS px for `cutawayMinPx`. `occlusion.test.ts` rebuilds the draw order of `scene()` and checks that nothing drawn later covers an opening; it found the residential yard trees covering the lower edge of the home windows, so they moved to the lot edge (gy 12).
