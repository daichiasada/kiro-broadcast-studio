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
| `src/variantB/theme.ts` | Tokens reusing `town/style.ts` and `palette.ts`. |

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
