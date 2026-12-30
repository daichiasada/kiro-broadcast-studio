# Tasks: MVP

Dates: plan backward from 2027-01-16 16:59 JST. Leave the last 3 days for video and article.

- [x] 1. Setup
  - [x] 1.1 Install/upgrade AWS CLI v2, confirm `aws amplifygen3 --help` works. Configure credentials.
  - [x] 1.2 Run `aws agent-toolkit add-skill --skill-name aws-amplify`. Save proof for submission.
  - [x] 1.3 `npm create vite@latest app -- --template react-ts`, add Tailwind, Vitest.
  - [x] 1.4 `aws amplifygen3 local init --type fullstack`. Set region ap-northeast-1. Commit.
- [x] 2. Database and auth (R5, R6)
  - [x] 2.1 Migration: `kiros`, `events`, `kiro_logs` with RLS and grants.
  - [x] 2.2 Guest bootstrap module (`src/guest.ts`) per design.md.
  - [x] 2.3 RLS test script: own=1, other=0, anon=0.
- [x] 3. Station UI (R1, R2, R3)
  - [x] 3.1 SVG cross-section with 3 rooms and layer labels.
  - [x] 3.2 KiroCharacter component and state machine (idle/move/work/alert).
  - [x] 3.3 Click-to-info panel.
  - [x] 3.4 Seed Kiros per guest and load state from DB.
- [ ] 4. Events and Bedrock (R4)
  - [x] 4.1 Event panel with `Add CM Slot`, `Gateway Spike`.
  - [x] 4.2 Node API `/api/react` with JWT forwarding.
  - [ ] 4.3 Connect Bedrock integration (Nova), schema-validated output, fallback table. (code written and unit-tested; live Bedrock call untested, needs AWS credentials and deploy)
  - [x] 4.4 Speech bubbles, persist logs and state.
- [x] 3b. Three buildings with CM Creator, Program Creator and Viewer Kiros (R9)
- [x] 3c. CM spots of 15/30 s about AWS and Kiro updates (R10)
  - [ ] 3c.1 Before submission: re-check `shared/updates.json` against kiro.dev/changelog and AWS What's New, replace stale items.
- [ ] 3d. TV programs and channel (R12)
  - [x] 3d.1 Define programs (3 videos, 3 article programs, official sources only)
  - [x] 3d.2 Channel: program, break, program; skip to next break
  - [x] 3d.4 Production company (R12): own building, autonomous research/plan/produce/deliver, station decides which program and when, stand-by screen, reports back
  - [ ] 3d.3 Before submission: re-check every program source and that each YouTube video still embeds
- [ ] 3e. Breaking news from AWS Health (R13)
  - [x] 3e.1 Server: /api/health reads the public feed (cache, limits, cleaning, tests)
  - [x] 3e.2 Beacon, bulletin screen, channel interrupt, Kiro reactions, drill button
  - [ ] 3e.3 Before submission: check the feed URL still works and the bulletin shows nothing from other Regions
- [x] 3f. The Cloud as an AWS service map (R14)
- [x] 3g. CM agent: periodic trigger, Bedrock script, 15 s and 30 s versions (R10)
- [x] 3h. Kiro personas (R15). Order: 3h.1 first; then 3h.2 and 3h.4 in parallel (no shared files); then 3h.3; then 3h.5.
  - [x] 3h.1 Persona data (R15.1-R15.4, R15.18 helper). INDEPENDENT (no prerequisite). Done 2026-12-29. Reader test on all 30 small-talk lines done 2026-12-29 (before 3h.5) with two fresh subagents. Round 1 flagged unclear words and idioms ("airs", "dashboards", "flat lines on the graph", "all is well", "sit back", "cozy", "pass things along", a line with no verb, "this world", "CM" with no explanation); 24 lines were rewritten in plain words. Round 2 flagged "no big jumps on my charts", which was rewritten; its other items were correct guesses that the speaker, room and prop on screen make clear. Round 2 summary: "simple English words for TV and broadcasting through what each character does at work or at home", which matches the goal. Both lists are in the 3h.5 PR description.
    Files: `src/persona.ts` (types, `PROP_IDS`, `HABIT_IDS`, `personaLine`), `persona` on every `KiroDef` in `catalog.ts` (props, accents and habits from the design table, 3+ small-talk lines each), `src/persona.test.ts`.
    Tests: every Kiro has a persona with 1-2 props from `PROP_IDS`; accents match `#rrggbb` and are unique; lines are 12 words or fewer, printable ASCII, no digits, no `http`, no hype words; `personaLine` gives one sentence pair for every Kiro.
    Done when: `npm run check` passes and the reader test on all small-talk lines is recorded in the review notes (edu-writing-style).
  - [x] 3h.2 Character renderer and prop registry (R15.2, R15.3, R15.5-R15.8). Needs 3h.1. Done 2026-12-28. The station screenshot was checked by eye (Playwright's own Chromium, because the MCP browser had no Chrome); the image is not committed. The Station does not pass `blinking` or a habit yet: that is 3h.3.
    Files: `components/kiroProps.tsx` (`PROP_REGISTRY` for all 15 props), `components/kiroExpressions.ts` (`eyeShape`, `habitPose`), `components/KiroFigure.tsx`, `KiroCharacter.tsx` (pastel ghost removed, `data-kiro`, figure inside `.kiro-body`), `Station.tsx` passes `slug` and `persona` (blinking false, no habit yet). Tests: `kiroExpressions.test.ts`, `KiroFigure.test.tsx` (`renderToStaticMarkup`: every registry prop gives `data-prop`; body fill `#ffffff` and eyes `#000000` for every accent; same props give the same markup; no `class=`).
    Done when: `npm run check` and the existing `npm run e2e` pass; a browser screenshot of the whole station is in the review notes.
  - [x] 3h.3 Alive behaviour (R15.9-R15.17). Needs 3h.2. Done 2026-12-29. `quiet` is `channel.newsEvent` (set from the alert until the bulletin ends) or the 5 s all-clear window kept in `App.tsx`, so `useChannel.ts` did not need `emergencyActive`. The existing e2e ran against a throwaway mock backend (no local Docker stack in the cloud sandbox) and passed. The manual macOS reduced-motion check was not possible here (Linux sandbox, no display): the reduced-motion behaviour is covered by the emulated e2e in 3h.5; the owner's check on a Mac is still open.
    Files: `src/ambient.ts` + `ambient.test.ts` (interval bounds, `pickAmbient`: none when `quiet`, none when an ambient bubble is shown, only idle Kiros without a bubble, no repeated line; `bubbleFor`; import check of R15.17), `src/useReducedMotion.ts`, `src/useAlive.ts`, wiring in `App.tsx` (`quiet` window, `channel.emergencyActive` in `useChannel.ts` if needed) and `Station.tsx` (`data-ambient`, `aria-live="off"`).
    Done when: `npm run check` and the existing `npm run e2e` pass; a manual check with reduced motion on (macOS setting) is recorded.
  - [x] 3h.4 Info panel persona line and trademark footer (R15.18, R15.19). Needs 3h.1 only; can run in parallel with 3h.2 and 3h.3. Done 2026-12-28. The e2e check of the persona line and footer notice is in 3h.5.
    Files: `InfoPanel.tsx` (persona line under the role), `src/brand.ts` (`KIRO_TRADEMARK_NOTICE`), footer in `App.tsx`, `src/brand.test.ts` (string equals the one in `media/src/brand/KiroLogo.tsx`).
    Done when: `npm run check` and the existing `npm run e2e` pass.
  - [x] 3h.5 E2E for personas (R15.5-R15.7, R15.9-R15.11, R15.13, R15.14, R15.16, R15.18, R15.19). Needs 3h.2, 3h.3 and 3h.4. Done 2026-12-29. Full `npm run e2e` (9 tests) passed twice in a row against a throwaway mock backend and API (no local Docker stack in the cloud sandbox; AI routes gave the designed 502). Real-time waits kept the run near 2 min, so `page.clock` was not needed. The blink check uses a MutationObserver, because a 150 ms blink falls between 250 ms polls. Mutation check: with `quiet` forced to false the drill test failed (82 ambient sightings), and with reduced motion ignored the reduced-motion test failed. Still to run: `e2e-preview` on the PR preview.
    File: `e2e/characters.spec.ts`. Checks: every persona prop as `[data-kiro] [data-prop]`; `Gateway Spike` gives Gateway `data-eyes="wide"`; Tab to a Kiro and Enter opens the panel with the persona line; a blink, a habit and exactly one ambient bubble appear within 40 s; no `[data-ambient]` at any poll (every 250 ms) during the whole drill; reduced motion: no blink or habit for 40 s, one ambient bubble still appears, `.kiro-body` has `animation-name: none`; ambient bubble has `aria-live="off"`; footer shows the notice. Use `{ force: true }` when clicking Kiros (lessons.md). If real-time waits make the run too slow, use Playwright `page.clock` instead of longer timeouts.
    Done when: `npm run e2e` passes locally twice in a row (flake check).
  - [-] 3h.6 Open question for the owner, NOT scheduled: a visible "Pause animations" control. `edu-accessibility.md` (WCAG 2.2.2) asks for one beyond the OS setting, and habits add more automatic motion. It is new scope, so it needs the owner's OK before a requirement is written. DROPPED by the owner on 2026-12-28 (no pause control).
- [ ] 3i. Kiro Town (R16). Spec change: the owner approved it and answered Q1 to Q5 (issue #16); the sign name is "Kiro World Station". The owner's check of the `brand.md` handling of the Kiro name on the sign: approved by the owner (issue #16). The pure tasks 3i.1, 3i.2 and 3i.3 needed no approval, because they add new files only.
  Order: 3i.1, 3i.2 and 3i.3 are INDEPENDENT (new files only; they can run in parallel with each other and with 3h.3-3h.5). 3i.4 needs 3i.1 and 3h.5 done, because 3h.3 and 3h.5 also edit `Station.tsx`, `App.tsx` and the e2e files. Then 3i.5 and 3i.6 can run in parallel: 3i.5 edits only `RadioTower.tsx`, `Town.tsx` (tower slot) and `index.css`; 3i.6 edits only `InfoSheet.tsx`, the cards and `App.tsx`. Then 3i.7, then 3i.8, then 3i.9, then 3i.10, one after the other: they all edit `App.tsx` or `Town.tsx`.
  E2E for R16 goes in `e2e/town.spec.ts`. Each task adds its own tests there (write the test first).
  - [x] 3i.1 Palette and town layout data (R16.1, R16.6, R16.9 paths, R16.22 constants, R16.28). INDEPENDENT.
    Files: `src/town/palette.ts` (tokens, `TEXT_PAIRS`, `contrastRatio`), `src/town/layout.ts` (`VIEW`, `BUILDING_BOX`, `FLOOR_BOX`, `HOUSE_BOX`, `KIRO_SPOT`, `VISIT_SPOT`, `DOORS`, `STREETS`, `DELIVERY`, `TOWER`, `ANTENNAS`, `CUTAWAY_VIEW`, `MAP_FONT`, `MIN_TOWN_PX`), `src/town/layout.test.ts`, `src/town/palette.test.ts`.
    Tests: boxes do not overlap and lie inside `VIEW`; the station is widest and centered in the middle third; every `RoomId` and every Kiro slug has a spot inside its building or house; each `DELIVERY` path starts at a door, ends at the station door and lies on a `STREETS` segment; `MAP_FONT * MIN_TOWN_PX / VIEW.w >= 11`; every `TEXT_PAIRS` entry is 4.5:1 or more, and outline, focus and TV-state pairs are 3:1 or more.
    Done when: `npm run check` passes.
  - [x] 3i.2 Signal state (R16.3, R16.4, R16.5 constants, R16.26). INDEPENDENT.
    Files: `src/town/signal.ts` (`signalOf(block, spotPlaying)`, `signalLabel`, `FLICKER_MS`, `RING_CYCLE_MS`, `RING_BURST_MS`), `src/town/signal.test.ts`.
    Tests: `off` for no block, stand-by and resuming; `on` for a program and a CM break; `news` for the news block; labels for all three; `FLICKER_MS >= 1000`, `RING_CYCLE_MS >= 2000`, `RING_BURST_MS <= 5000`.
    Done when: `npm run check` passes.
  - [x] 3i.3 Status strip lines (R16.14). INDEPENDENT.
    Files: `src/town/status.ts` (`statusLines`), `src/town/status.test.ts`. Reuse `cmTitle`, `MAX_PLAYS` and the phase names from `useCmPipeline` and `useProduction`; do not change them.
    Tests: one case per block type (none, stand-by, resuming, program, CM break, news) and per agency and production phase; every line is 60 characters or fewer, starts with "On air:", "Next break:" or "Agency:", and follows `edu-writing-style.md` (no hype words).
    Done when: `npm run check` passes.
  - [x] 3i.4 Town panorama with every Kiro at its window (R16.1, R16.2 without rings, R16.7, R16.8, R16.9, R16.23, R16.25, R16.27, R16.29, R16.30). Needs 3i.1 and 3h.5.
    First: record the baseline JS gzip size from `npm run build` in the review notes (R16.29).
    Files: `components/Town.tsx`, `TownSky.tsx`, `TownBuildings.tsx`; `Station.tsx` becomes a re-export of `Town`; building groups get `data-building`, `role="button"`, labels and `onSelect('bld:<id>')` (the sheet comes in 3i.6, so selection only sets the id for now); the station sign `[data-station-sign]` with `STATION_SIGN = "Kiro World Station"`; houses with window, TV text and `data-antenna`; a tower body with `data-tower` and `data-signal` (no rings yet); `src/town/source.test.ts` (no hex outside the palette, no `requestAnimationFrame` or `setInterval`, no import from `media/` and no logo reference). Update the smoke test selector from `/Four buildings/` to `/Kiro Town/` (R16.1 changes it).
    E2E: the town, streets, buildings, houses, antennas and tower exist; `[data-kiro]` count equals the number of Kiros, each inside its building or house box; target sizes of 24 px or more at 1440 x 900; reduced motion gives `transition-duration: 0s` on `.kiro-pos`.
    Done when: `npm run check` and all of `npm run e2e` pass; a screenshot of the town at 1440 x 900 is in the review notes.
  - [x] 3i.5 Radio tower rings and flicker (R16.3, R16.4, R16.5, R16.26). Needs 3i.2 and 3i.4. Can run in parallel with 3i.6.
    Files: `components/RadioTower.tsx`, its slot in `Town.tsx`, ring and flicker keyframes plus the reduced-motion rule in `index.css`. Station passes `signalOf(...)` from the props it already has.
    E2E: `data-signal` is `off` before the first program, `on` while it airs, `news` during the drill (and each house TV reads NEWS, R16.2), `on` after the hand-back; `data-flicker="true"` at the drill start, gone 2 s later; rings are absent when the signal is `off`; reduced motion gives `animation-name: none` on every `[data-ring]`.
    Done when: `npm run check` and `npm run e2e` pass; the frame-by-frame flash count of the drill start is in the review notes.
  - [x] 3i.6 Info sheet replaces the text cards (R16.15, R16.16). Needs 3i.4. Can run in parallel with 3i.5.
    Files: `components/InfoSheet.tsx`; `AgencyCard.tsx`, `ProductionCard.tsx` and `StationCard.tsx`, split from `CmPanel.tsx` without changing their text, plus the station log from `EventPanel.tsx`; `App.tsx` renders the sheet instead of the right column. Leave `OnAir` where it is until 3i.8. Delete `CmPanel.tsx` when it is empty. Update the "Gateway Spike" e2e test to open the station sheet before it reads "Station log" (R16.15 moves it).
    E2E: Master Control Kiro opens the sheet with its persona line, and focus is on the heading; Esc closes it and focus returns to the Kiro; the station sheet shows "Program guide" and "Station log"; the Bedrock tile still shows "Official documentation"; a bottom sheet at 390 x 844 is 70% of the height or less; a focused element is not fully covered by the sheet.
    Done when: `npm run check` and `npm run e2e` pass.
  - [x] 3i.7 Cutaways (R16.10, R16.11, R16.12, R16.13). Needs 3i.5 and 3i.6.
    Files: `Town.tsx` (`data-camera`, `CUTAWAY_VIEW`, `data-facade`, floor labels with layer, `data-cutaway`), `App.tsx` (open building state, "Back to town" button, Esc, focus return, closing when focus leaves the building), the reduced-motion rule in `index.css`. Selecting a building opens its cutaway and its sheet.
    E2E: Tab to the station, press Enter, read `aria-expanded="true"` and the three floor names with "Layer:"; Back to town and Esc both close it and return focus; tabbing past the station closes it; `[data-kiro="ops"]` is the same node before and after; the drill with the cutaway open shows `.emergency-frame` and the "Breaking news" region; reduced motion gives `transition-duration: 0s` on `[data-camera]`.
    Done when: `npm run check` and `npm run e2e` pass.
  - [x] 3i.8 Status strip and On-air dock (R16.14, R16.17, R16.18, R16.19). Needs 3i.3 and 3i.7.
    Files: `components/StatusStrip.tsx`, `components/OnAirDock.tsx`, the "On air" sign above the TV station in `TownBuildings.tsx` (display only and a button that calls `focusOnAir()`; the player stays in `OnAirDock`), `App.tsx` layout (header, strip, demo row, town and dock). `EventPanel` becomes the one-row demo bar with the same button names.
    E2E: the strip shows its three lines; "Watch" and the "On air" sign both bring "Skip to the next" into view; the sign reads the on-air state in words; the iframe is the same node after opening and closing a sheet and a cutaway; 150 words or fewer in the first screen at 1440 x 900 with no sheet open (bubbles and dock excluded).
    Done when: `npm run check` and `npm run e2e` pass.
  - [x] 3i.9 Screen sizes (R16.20, R16.21, R16.22, R16.23 at 390 px). Needs 3i.8.
    Files: `App.tsx` and `Town.tsx` layout classes, `[data-town-pan]` with the initial `scrollLeft`, sticky strip; remove the `Station.tsx` re-export and update imports. Update `structure.md` (`Town.tsx` is the SVG world, `src/town/` holds the pure town modules).
    E2E at 390 x 844: `scrollWidth <= 390`; the pan area starts with the station centered; the strip is visible after scrolling down 600 px; every map text and bubble is 11 CSS px or more; targets are 24 px or more. At 1440 x 900: the town, the three houses, the strip and the dock sit inside the first screen; text is 11 px or more. At both sizes, Tab reaches the 6 tiles, the 3 buildings and every Kiro in reading order, and each opens its sheet with Enter (R16.24).
    Done when: `npm run check` and `npm run e2e` pass; screenshots at 390 x 844 and 1440 x 900 are in the review notes.
  - [ ] 3i.10 Verification pass (all of R16). Needs 3i.9. Verifier task; changes no code.
    Run `npm run e2e` twice in a row (flake check) and `npm run secrets`. Compare the JS gzip size with the 3i.4 baseline (21.5 kB or less, 185,053 bytes, R16.29; lowered after #74 from 35 kB, which was raised per #160 from 25 kB and per #116 from 15 kB). Check that the dependency lists in `package.json` are unchanged. Check new colours with a contrast checker, use the town with the keyboard only, then with VoiceOver for one program and one drill. Record every result in the review notes.
    Done when: all of the above are recorded and pass, or each failure has a follow-up task.
- [x] 17. Factory status in the Cloud area (R17). Spec change: needs owner approval (issue #11).
  - [x] 17.1 Backend: `server/factory.mjs`, `GET /api/factory`, tests (R17.1 to R17.5).
    Done when: `npm run check` passes.
  - [x] 17.2 UI: Factory tile in the Cloud area with state in words (R16.25, R17.5).
    Status: partly done. Done: `npm run check`, e2e twice (43 passed each, mock backend), JS size (+4.6 kB), dependencies unchanged, contrast calculation, scripted keyboard walkthrough, R16 coverage matrix. Remains: `npm run secrets`, VoiceOver, human keyboard run, e2e on the real stack and the PR preview, R16.26 frame count, follow-up tasks for the gaps. See `review-notes.md`.
- [ ] 3j. Before and after screenshots on UI PRs (R18, issue #33). Spec change: needs owner approval; the owner approved the work in issue #33. It touches `.github/` (gate agents-hooks-CI), which the issue asks for.
  - [x] 3j.1 `app/e2e/capture.spec.ts`: two viewports, three screens, skipped without `CAPTURE_DIR` (R18.1 to R18.4).
  - [x] 3j.2 `.github/workflows/pr-screenshots.yml`: capture before and after, size check, `screenshots` branch, one marker comment (R18.1, R18.5 to R18.8). Checked by YAML parse, `bash -n` and a dry run with a stub `gh`.
  - [ ] 3j.3 Run it once on a real PR preview and record the result in the review notes. Needs the repository variable `PRODUCTION_URL` (its host must end in `--kiro-broadcast-studio.amplify.app`, check this first; otherwise pass `before_url` or adjust the regex) and a deployed preview. Cover: first run (orphan branch), a rerun (comment update), a push race, and a PR that adds a screen (before shows "(none / なし)").
    Done when: the comment shows both pictures for all six pairs, and a rerun updates the same comment.
- [x] 5. Resilience and polish (R7)
  - [x] 5.1 Wake-up/loading state and error handling.
  - [x] 5.2 Accessibility: keyboard focus on Kiros, reduced motion.
  - [x] 5.3 English copy review.
- [ ] 6. Deploy
  - [x] 6.1 `aws amplifygen3 create` and `deploy` to preview, verify Bedrock path (a green deploy does not prove the AI call works; check logs). Done: https://preview-qma3--kiro-broadcast-studio.amplify.app . Verified in the cloud: guest sign-in, Gateway Spike lines and CM scripts from Bedrock (tile says Live replies), AWS Health feed, no failed requests.
  - [ ] 6.2 Promote to production in ap-northeast-1. Test as a fresh guest in a private window.
  - [ ] 6.3 Estimate running cost for the article.
- [ ] 7. Submission
  - [ ] 7.1 README (setup, architecture, guest mode, sleep note). Public GitHub repo.
  - [ ] 7.2 Demo video under 3 min, English.
  - [ ] 7.3 Article 500+ words with all required sections.
  - [ ] 7.4 Final check of Rules page, then submit before the deadline.
  - [ ] 7.5 Day before judging: open app, `aws amplifygen3 backend resume` if needed.

- [ ] 8. Agent activity viewer (R17). Spec change: needs owner approval (issue #5); open questions Q1 to Q6 are in R17. Nothing here is built yet. The spec pull request carries `pause-automerge` until the owner answers. Gated parts ship as their own pull requests: 8.2 (`app/migrations` and `app/scripts`) and 8.3 (`app/server`). Order: 8.1 first, merged; then 8.2 and 8.3 in parallel (8.3 needs 8.1 merged); then 8.4; then 8.5; then 8.6; then 8.7.
  - [ ] 8.1 Pure redact and activity builder (R17.4, R17.7, R17.13, R17.20, R17.23). INDEPENDENT, no gate (new files only).
    Files: `shared/redact.mjs` (`redact(text)`), `src/activity.ts` (`buildRows`, the batching queue with an injected store, role table `ACTIVITY_AGENTS` with groups), tests next to them.
    Tests: one positive case per pattern of R17.7 and one negative case; unknown fields dropped; 200 and 1000 character cuts with the `truncated` flag; no prompt or reply rows for Master Control, Program Creator, Engineer and Viewers; failing store does not throw and sets the notice once; batch interval of 2 s; every slug of the table exists in `KIROS`.
    Done when: `npm run check` passes.
  - [ ] 8.2 Migration `agent_activity` with RLS, trim trigger and rls-check update (R17.8, R17.9, R17.11, R17.14). GATED: `app/migrations`, own PR, label for the migration gate. It also edits `app/scripts/rls-check.mjs`, a path that defines what CI checks (`autonomy.md`), so the owner must approve for that reason too. INDEPENDENT of 8.1 and 8.3.
    Files: new file in `app/migrations/`, `app/scripts/rls-check.mjs`, and the sync step the repo already uses (`npm run migrations:check`). Do not edit existing migrations.
    Tests: `rls-check.mjs` with two guests (own = 1, other = 0, anon = 0, update denied, delete own only); 205 inserts leave 200; a row older than 7 days of another guest is removed by the next insert while that guest's rows stay unreadable to the inserter.
    Done when: `npm run check` passes and the owner approves the migration.
  - [ ] 8.3 Server trace in `/api/cm` and `/api/react` (R17.12, R17.21). GATED: `app/server` (paid API path), own PR. No extra Bedrock call, no prompt change, no admin key, no logging of the trace. Needs 8.1 merged first (imports `shared/redact.mjs`); independent of 8.2.
    Files: `app/server/app.mjs`, `app/server/cmCopy.mjs` only if needed, `app/server/app.test.mjs`.
    Tests: trace present on success and on 502; existing response fields unchanged; fake `generate` is called once; trace passes through `redact`, including masking of an environment variable value.
    Done when: `npm run check` passes and the owner approves the server change.
  - [ ] 8.4 Writers in the hooks (R17.13, R17.14, R17.20). Needs 8.1; the table (8.2) and the trace (8.3) are not required to merge first, because the helper drops rows silently (R17.13). No gate.
    Files: `src/useCmPipeline.ts`, `src/useProduction.ts`, `src/useChannel.ts`, `src/useHealth.ts`, `src/useEvents.ts`, the reset handler in `src/App.tsx` (delete the rows, then `resetGuest()` from `src/guest.ts`), and a small `src/useActivity.ts` store. Use the `trace` when present.
    Tests: hook level unit tests for one decision row per agent; reset deletes the rows; existing tests unchanged.
    Done when: `npm run check` passes.
  - [ ] 8.5 Viewer UI with all states (R17.1 to R17.3, R17.5, R17.6, R17.10, R17.15 to R17.19, R17.22). Needs 8.1 and 8.4. No gate.
    First: record the baseline JS gzip size from `npm run build` in the review notes (R17.23).
    Files: `components/ActivityPanel.tsx`, the "Activity" button and layout in `App.tsx`, styles in `index.css` (reduced motion), new colour pairs in `src/town/palette.ts` `TEXT_PAIRS` if any.
    Done when: `npm run check` passes and a screenshot at 1440 x 900 and 390 x 844 is in the review notes.
  - [ ] 8.6 E2E on the preview and accessibility check (R17.3, R17.5, R17.6, R17.10, R17.14 to R17.18). Needs 8.2, 8.3 and 8.5.
    E2E: open the panel; see a CM Creator conversation with its prompt and reply; after Gateway Spike see the Gateway Kiro prompt and reply; no email or UUID is on screen; route-mocked 502 shows the error row and the fallback badge; Retry after a failed read; reset deletes the old guest's rows (read before the reload); keyboard only run; `reducedMotion: 'reduce'`; 390 x 844 has `scrollWidth <= 390`.
    Done when: `npm run check` and `npm run e2e` pass twice in a row, and `npm run secrets` is clean.
  - [ ] 8.7 Spec ticked and README mention (R17.21, R17.24). Needs 8.6. Verifier task; changes docs only.
    Tick the tasks above, record the gzip size against the 8.5 baseline (15 kB or less), check that the dependency lists are unchanged, and add one line to the README about the Activity panel.
    Done when: all of the above are recorded.

- [x] 9. Run sheet (R19, issue #7). Spec change: needs owner approval. No DB, no Bedrock, no AWS resource.
  - [x] 9.1 `src/runSheet.ts` and `runSheet.test.ts` (R19.1 to R19.4, R19.6).
  - [x] 9.2 `components/RunSheet.tsx` in the station sheet for designs A and B, `e2e/runsheet.spec.ts` (R19.5). The e2e runs against the local stack or the PR preview.

## Deploy runbook (task 6)
Credentials live in `app/.env` (ignored by Git). Run AWS commands through `app/scripts/aws.sh`.
```bash
cd app
./scripts/aws.sh aws amplifygen3 create --name kiro-broadcast-studio --region ap-northeast-1   # done: scoped IAM role, preview + production
./scripts/aws.sh aws amplifygen3 integration connect bedrock --name ai \
  --arn arn:aws:bedrock:ap-northeast-1:<account>:inference-profile/jp.amazon.nova-2-lite-v1:0 --env preview --env production   # done
./scripts/aws.sh aws amplifygen3 deploy --env preview        # 6.1
./scripts/aws.sh aws amplifygen3 logs get --env preview ...  # check /api/cm and /api/react really reached Bedrock
./scripts/aws.sh aws amplifygen3 deploy --env production     # 6.2, only after preview is verified
```
Model: `jp.amazon.nova-2-lite-v1:0` (Japan-only inference profile, tested with the CM script prompt). Fallback: `apac.amazon.nova-lite-v1:0`.
A green deploy does not prove the AI calls work: check the logs. After the contest, disable the access key.

## Backlog
- Ideas for a world where Kiros are alive: `.kiro/specs/backlog/alive-world.md` (A1-A12, not approved yet). The planner turns one into a requirement when the owner picks it.
