# Tasks: A/B test and city-sim UI

Slices map to GitHub child issues of #177. Each slice is one PR.

- [x] 1. Spec (#178, branch `factory/178-ab-spec`)
  - [x] 1.1 requirements.md, design.md, tasks.md (R1 to R7)
- [x] 2. Assignment, measurement, report (#179, `factory/179-ab-measure`) (R1, R2, R4, R5)
  - [x] 2.1 `src/ab/assign.ts` with unit tests: stable, `?ui=` override, storage failure, 50/50 (R1.1 to R1.4, R1.6)
  - [x] 2.2 `src/ab/track.ts` with queue, bearer, drop on failure, time buckets (R4.1 to R4.3)
  - [x] 2.3 `POST /api/ab` with validation and tests: valid, invalid, unauthenticated (R4.4, R4.5)
  - [x] 2.4 Footer "View: A | B" switch; B stub returns the A layout; wire exposure, Kiro click, building open, drill, panel events (R1.5, R2.1, R2.2, R4.1)
  - [x] 2.5 `scripts/ab-report.mjs` with pure functions, fixture test (R5.1 to R5.4)
  - [x] 2.6 README "A/B test" section (R5.5)
- [x] 3. HUD and build menu shell (#180, `factory/180-ab-hud`) (R3.1, R3.2, R3.8, R3.9, R6, R7.1)
  - [x] 3.1 `CityShell.tsx` lazy chunk, same props and handlers as A
  - [x] 3.2 `TopHud.tsx` indicator chips and `indicators.ts` tests (R3.1)
  - [x] 3.3 `BuildMenu.tsx` with existing actions only (R3.2)
  - [x] 3.4 `theme.ts`, reduced motion, phone layout (R6.1 to R6.4)
  - [x] 3.5 Render tests; screenshots at 1440x900 and 390x844 for both variants
- [x] 4. Zoom, minimap, tooltip, ticker (#181, `factory/181-ab-town`) (R3.3 to R3.7)
  - [x] 4.1 Zoom and pan with clamp tests (R3.3)
  - [x] 4.2 `Minimap.tsx` with mapping tests (R3.4)
  - [x] 4.3 Info panel and bottom sheet (R3.5)
  - [x] 4.4 Tooltip cards (R3.6)
  - [x] 4.5 `NewsTicker.tsx` with item derivation tests (R3.7)
  - [x] 4.6 Track `panel_open` and `building_open` in B (R4.1)
- [x] 5. Polish, accessibility, bundle test, docs (#182, `factory/182-ab-polish`) (R6, R7)
  - [x] 5.1 Update `bundle.test.ts`: entry limit kept, separate B chunk cap (R7.2, R7.3)
  - [x] 5.2 Playwright audit: text size, contrast, tab order, focus, aria, reduced motion; fix defects (R6.1 to R6.4)
  - [x] 5.3 `e2e/ab.spec.ts` for `?ui=a`, `?ui=b` persistence and the switch link (R1.3, R1.5)
  - [x] 5.4 Tick this file, finish README, final screenshots under `/projects/sandbox/.work/ab-final/`
