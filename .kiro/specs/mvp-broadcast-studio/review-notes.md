# Review notes

## 3i.10 Verification pass (R16)

Task 3i.10, issue #29. Verifier task: no app code was changed. Facts only. A check is marked as passed only if it ran. 3i.10 stays unticked in `tasks.md` because several checks could not run in this environment (see section 7).

### 1. Environment

- Linux sandbox. No Docker, no gitleaks, no macOS.
- `npm run e2e` ran against a throwaway mock backend (mock server plus Vite dev server, started by a script outside the repo), NOT against the real local Amplify stack and NOT against the PR preview (`e2e-preview` workflow).
- Because the backend is a mock, results about real Bedrock replies, real database state, real YouTube playback and real Amplify behaviour are not covered by this pass.
- The mock, the scripts and the logs below live outside the repository and are not committed.

### 2. Results measured

| Check | Result |
| --- | --- |
| `npm run check` (in `app/`) | Passed. 22 unit test files, 219 tests passed. Build OK. |
| `npm run e2e`, run 1 | 43 passed (2.2 min), 0 failed, 0 flaky. |
| `npm run e2e`, run 2 (right after run 1) | 43 passed (2.2 min), 0 failed, 0 flaky. |
| `npm run secrets` | NOT RUN. gitleaks is not installed in this sandbox. The owner must run it. CI runs a full-history secret scan on the PR. |
| JS size, Vite main chunk (gzip) | 140.14 kB now vs 135.36 kB at the 3i.4 baseline = +4.78 kB. |
| JS size, all `dist/assets/*.js` summed with `gzip -9` | 168,230 bytes now vs 163,553 bytes at baseline = +4,677 bytes (+4.6 kB). |
| R16.29 limit (+15 kB) | Pass on both measures. |
| Dependencies (R16.29) | `git diff 0177e87^ HEAD -- app/package.json app/package-lock.json` is empty (re-run while writing these notes). The last commit that touched `app/package.json` is `10307f7`, before R16. Pass. |

Notes on the e2e runs: logs are `/projects/sandbox/.mock/e2e-3i10-1.out` and `e2e-3i10-2.out` (not committed). The two runs are the flake check; a third run was not done.

Note on the size baseline: task 3i.4 asked for the baseline to be recorded in the review notes. No review notes file existed before this one, so the baseline figures (135.36 kB main chunk, 163,553 bytes summed) come from the 3i.4 measurement supplied to this pass, not from a file in the repository. The "now" figures were measured on this branch.

### 3. Contrast (R16.28)

Method: a throwaway script outside the repo (`/projects/sandbox/.mock/r16-3i10/contrast.mjs`) reads the hex colours and the `TEXT_PAIRS` entries from `app/src/town/palette.ts` and computes the WCAG 2.x ratio with its own luminance code. It does not import `contrastRatio`. Result: 31 pairs, 0 below their threshold. The ratios agree with what `palette.test.ts` requires.

Thresholds: 4.5 for text, 3 for outline, focus ring, TV state text and signal colours.

| Pair | Ratio | Min |
| --- | --- | --- |
| text #111827 on sky #dbeafe | 14.54 | 4.5 |
| text on cloud #ffffff | 17.74 | 4.5 |
| text on ground #e6efd5 | 14.93 | 4.5 |
| text on sidewalk #d1d5db | 12.04 | 4.5 |
| text on agency #fff0e0 | 15.87 | 4.5 |
| text on production #fde8f1 | 15.20 | 4.5 |
| text on station #e3f2fd | 15.53 | 4.5 |
| text on house #fff4d6 | 16.19 | 4.5 |
| text on window #bfdbfe | 12.48 | 4.5 |
| sign text (streetMark #f9fafb) on street #4b5563 | 7.23 | 4.5 |
| outline #4b5563 on sky | 6.19 | 3 |
| outline on ground | 6.36 | 3 |
| outline on agency | 6.76 | 3 |
| outline on production | 6.47 | 3 |
| outline on station | 6.62 | 3 |
| outline on house | 6.90 | 3 |
| focus #1d4ed8 on sky | 5.49 | 3 |
| focus on cloud | 6.70 | 3 |
| focus on ground | 5.64 | 3 |
| focus on agency | 6.00 | 3 |
| focus on production | 5.74 | 3 |
| focus on station | 5.87 | 3 |
| focus on house | 6.12 | 3 |
| focus on window | 4.72 | 3 |
| TV state text on SHOW #fde68a | 14.24 | 3 |
| TV state text on CM #bbf7d0 | 14.64 | 3 |
| TV state text on STANDBY #e5e7eb | 14.33 | 3 |
| TV state text on NEWS #fcd34d | 12.30 | 3 |
| signal on #15803d vs sky | 4.11 | 3 |
| signal news #b45309 vs sky | 4.12 | 3 |
| signal off #6b7280 vs sky | 3.96 | 3 |

Gaps: colours used in the town art that are not covered by a `TEXT_PAIRS` entry. The ratios below were computed by the same script. They are not checked by any test.

| Use in the art | Pair | Ratio | Needs | Status |
| --- | --- | --- | --- | --- |
| Map text on the white cards (service tiles, signs, room cards) | text on cardFill #ffffff | 17.74 | 4.5 | OK (same value as the cloud pair) |
| Outline of cards and tiles | outline on cardFill | 7.56 | 3 | OK |
| Roof outline (`TownBuildings.tsx` roofs, house roofs, tower body) | outline #4b5563 on roof #9ca3af | 2.98 | 3 | Below 3:1 by 0.02. Not declared in `TEXT_PAIRS`. |
| Tree outline | outline on tree #86c78f | 3.81 | 3 | OK |
| Service tile border colours (state shown also in tile text) | tile.on 3.30, tile.warn 3.19, tile.off 4.83, tile.alert 4.83 on cardFill | see left | 3 | OK |
| Tower lamp fill vs roof-coloured tower body | signal.on #15803d vs roof | 1.98 | 3 | Below 3:1. The lamp has its own outline stroke (`outline` colour) and the state is also in the tower label. Not declared in `TEXT_PAIRS`. |
| Rings over ground, station, house, cloud | signal.on vs ground 4.22, station 4.39, house 4.58, cloud 5.02 | see left | 3 | OK |
| Envelope colours on white | reportAgency 7.10, reportProduction 6.04 | see left | 3 | OK |
| Tape edge on tape | tapeEdge vs tape | 3.30 | 3 | OK |
| Reel edge on reel | reelEdge #312e81 vs reel #6366f1 | 2.56 | 3 | Below 3:1. The reel is a travelling decorative item. Not declared in `TEXT_PAIRS`. |
| Service tile focus ring | #7c3aed (hard-coded in `src/index.css` line 50) on white 5.70, on sky 4.67 | see left | 3 | OK by calculation, but the colour is not in `palette.ts`, so no test covers it |
| Kiro focus glow | #7c3aed drop-shadow (`src/index.css` line 4), vs sky 4.67, ground 4.80, window 4.01 | see left | 3 | OK by calculation, same gap |
| Building and sign focus ring | #1d4ed8 (`src/index.css` lines 54, 57) = `PALETTE.focus` | see section above | 3 | Covered by the focus pairs |

Other findings from the same read:
- The pair "sign text on street" in `TEXT_PAIRS` does not match a real use: `PALETTE.streetMark` is only used for dashed street lines (`TownBuildings.tsx` lines 36 and 38). The sign text on the map is `PALETTE.text` on `cardFill`.
- `src/index.css` holds hex colours (lines 4, 15, 16, 50, 54, 57). The R16.6 unit test scans `src/town/*.ts` and `components/Town*.tsx` only, not CSS.
- Contrast was checked by calculation only. No pixel-level or screenshot-based contrast check was done.

### 4. Keyboard only

Automated (passed in both e2e runs): `town.spec.ts` "1440 x 900: Tab reaches the 6 tiles, the 3 buildings and every Kiro in reading order (R16.24)" and "phone: 390 x 844 > Tab reaches the 6 tiles, the 3 buildings and every Kiro; Enter opens a sheet (R16.24)".

A human keyboard session was NOT done.

Scripted keyboard-only walkthrough (not a human session): a throwaway Playwright script (`/projects/sandbox/.mock/r16-3i10/kb.mjs`, real Chromium, run against the mock backend through the mock run script, base URL `http://localhost:5173`). It used only `Tab`, `Enter`, `Space` and `Esc` after page load. It ran at 1440 x 900 and at 390 x 844. What it recorded:

- First Tab stops, both sizes: "Watch" button, the town pan area ("Town map. Scroll sideways..."), the six service tiles, the "On air" sign, then Ad Agency, Production Company, Broadcast Station, then the Kiros. 60 Tab presses reached 24 distinct stops at 1440 and 47 at 390 (the difference was not investigated; the e2e tests above check that every Kiro is reached).
- Enter on the Broadcast Station: `aria-expanded="true"`, the station cutaway present, the station sheet open, focus on the sheet heading. Esc: `aria-expanded="false"`, cutaway and sheet gone, focus back on the station. Same at both sizes.
- Enter on Master Control Kiro: sheet open, focus on its heading. Esc: sheet closed, focus back on the Kiro. Same at both sizes.
- Space on the Ad Agency: `aria-expanded="true"`. Esc: `aria-expanded="false"`, focus back on the agency. Same at both sizes.
- Focus on "Run a breaking news drill", Enter: the tower reached `data-signal="news"` with the label "Radio tower, breaking news", `.emergency-frame` visible, "Breaking news" region visible. After the hand-back, the tower read `data-signal="on"` again. Same at both sizes.
- What it did not show: the script did not look at screenshots, so whether the focus ring is visible was not judged by eye. Computed `outline-style` is `none` on the SVG groups; the rings are drawn by CSS rules on strokes and drop-shadows (`src/index.css` lines 4, 50, 54, 57), which the script did not read back. At 390 the "On air" sign box started left of the viewport (x = -22) while the pan area was scrolled, which is the sideways pan by design. Starting a program with the keyboard (the "program" half of the keyboard session) was not driven separately; the station was already on air in the mock.

### 5. VoiceOver (one program, one drill)

NOT RUN. Needs macOS with VoiceOver. The owner should listen for:

- The town image: the SVG is announced as an image with a name starting "Kiro Town".
- Building buttons: "Ad Agency, open the inside view", "Production Company, open the inside view", "Broadcast Station, open the inside view", and that the state change is announced as expanded or collapsed (`aria-expanded`) when a cutaway opens and closes.
- Kiros: "<name>, <state>" and that Esc returns focus to the Kiro or building that opened a sheet.
- The sheet: focus moves to its heading and the heading is read.
- The tower: "Radio tower, off air", "Radio tower, on air", "Radio tower, breaking news", and whether it is announced when the signal changes.
- The status strip: the three lines ("On air: ...", "Next break: ...", "Agency: ... · Production: ...") are read in a sensible order and not repeated on every tick.
- The "On air" sign (button): "On air: <state>. Watch the broadcast".
- Drill: the "Breaking news" region is announced when it appears, and the Kiro speech bubbles (`role="status"`) are read without being read twice.
- Decorative parts (streets, trees, lamp posts, rings, windows) are not read.
- Program: with a program on air, nothing in the town reads out of date (title in the strip and sign).

### 6. R16 coverage matrix

Verdicts: **automated** (the Check text of the requirement is covered by a test that ran and passed), **partly automated** (some parts covered), **not covered by a test** (manual or owner check). Sources: `app/e2e/town.spec.ts` (T), `app/e2e/smoke.spec.ts` (S), `app/e2e/characters.spec.ts` (C), and unit tests in `app/src/town/` and `app/src/components/`. I read the test bodies; I did not rely on requirement IDs in test names.

| Req | Short name | Covering tests | Verdict |
| --- | --- | --- | --- |
| R16.1 | One SVG panorama, sign, streets, houses | T "the town has streets, three buildings, three houses with antennas, a tower and the sign" (role, name `Kiro Town`, 2+ streets, buildings, houses, sign text, station widest and in middle third); T "every Kiro is drawn once..." (Engineer Kiro inside the sky); S "the cloud shows the AWS services" (6 tiles); `layout.test.ts` (no overlap, inside view, station widest and centered) | partly automated. Trees and lamp posts are not asserted. |
| R16.2 | Tower, antennas, TV state | T town test (1 tower, 3 antennas, house text SHOW/CM/STANDBY/NEWS); T "the tower signal follows the channel" (NEWS in each house during the drill) | automated. Window and glow shapes are not asserted beyond the text. |
| R16.3 | Signal `data-signal`, rings, label | `signal.test.ts` (`signalOf`, `signalLabel`); T "the tower signal follows the channel..." (off, on, news, on; labels; no rings when off; rings toward all three houses) | automated |
| R16.4 | One flicker only | `signal.test.ts` (`FLICKER_MS >= 1000`); T tower test (MutationObserver records exactly one flicker on and one off over the whole bulletin; `data-flicker="true"` at the start, gone 2 s later) | automated |
| R16.5 | Slow rings, 5 s burst, reduced motion | `signal.test.ts` (constants); T "reduced motion: rings are static..." (`animation-name: none` on rings and on `[data-rings]`) | partly automated. The 5 s stop is checked only as a constant, not observed. |
| R16.6 | Colours only in `palette.ts` | `source.test.ts` (no hex literal in `src/town/*.ts` and `Town*.tsx`); `palette.test.ts` (only hex values) | partly automated. `src/index.css` has hex colours (lines 4, 15, 16, 50, 54, 57) and is not scanned. `RadioTower.tsx`, `StatusStrip.tsx`, `OnAirDock.tsx`, `InfoSheet.tsx` are not matched by the `Town*.tsx` glob (a manual grep found no hex in them). "Day and night not built" has no test. |
| R16.7 | Every Kiro once, inside its building | T "every Kiro is drawn once, inside its building or house..." (cutaway closed only) | partly automated. "With the cutaway open" is not checked. |
| R16.8 | Existing hooks keep working | Whole existing unit and e2e suite (S, C, T) passed twice | automated (regression only; no test lists every hook) |
| R16.9 | Visits, travel along streets, reduced motion | `layout.test.ts` (each delivery path starts at a door, ends at the station door, lies on a street); T "reduced motion: Kiros jump without a transition" (`.kiro-pos`) | partly automated. Tape, reel and envelope travel and timing constants are not observed in e2e. Reduced motion for tapes, reels and envelopes is not tested. |
| R16.10 | Buildings are buttons, cutaway | T "Enter on the station opens the cutaway with three floors and their layers"; T "the agency and the production company open cutaways..." (Space); T "a building is a button that takes keyboard focus" | automated |
| R16.11 | Back to town, Esc, focus, zoom time | T "Back to town and Esc close the cutaway..."; T "tabbing past the last station Kiro closes the cutaway..."; T "reduced motion: the camera moves without a transition"; T "the camera zoom takes 400 ms or less" (reads the CSS transition duration) | automated. The 400 ms is a CSS value, not a measured animation. |
| R16.12 | No Kiro created or copied | T "opening and closing a cutaway keeps the same Kiro node" (Kiro count and node identity) | partly automated. Only Kiros are checked, not bubbles, tapes, reels or envelopes. |
| R16.13 | Emergency frame with cutaway open | T "the drill with the station cutaway open shows the emergency frame and the Breaking news region" | automated |
| R16.14 | Status strip | `status.test.ts` (each block type, phases, 60 characters or fewer); T "the status strip shows its three lines..." (1440); T phone "the strip stays visible after scrolling down 600 px" (390) | automated |
| R16.15 | Info sheet content | T Master Control persona line; T station sheet ("Program guide: up next", "Station log"); T Bedrock tile ("Official documentation"); T agency sheet (trigger button, "Reports from the station"); T "each building opens its own sheet" | partly automated. Production sheet content, "aired n/3", "Programming Kiro decides", the program and CM libraries are not asserted. The four old cards being gone is covered only by the 150-word test. |
| R16.16 | Sheet placement and focus | T "at 1440 px the sheet is a side panel..." (width 400 or less, map unchanged, no focused element fully covered); T narrow "the sheet is a bottom sheet of 70% of the height or less"; T Master Control and close-button tests (focus to heading, Esc and Close return focus) | automated |
| R16.17 | On-air dock and sign | T "the status strip shows its three lines and the sign reads the on-air state in words"; T "the dock is on the page at 1440 x 900..." (dock node identity through a sheet and a cutaway); T "narrow dock" (Watch and the sign bring "Skip to the next" into view) | partly automated. The iframe identity check passes vacuously when no iframe is on air at that moment (the test allows `null`). The sign text is checked for stand-by, program and news, not for the CM state. |
| R16.18 | 150 words on first screen | T "150 words or fewer in the first screen with no sheet open" | automated |
| R16.19 | Demo controls, one row | T "the demo row keeps its three buttons in one row under the strip"; T "the AWS Health list is on the AWS Health tile card"; S tests click the buttons by name | automated |
| R16.20 | Fits 1440 x 900 | T "1440 x 900: the town, the houses, the strip and the dock fit the first screen..." | automated |
| R16.21 | 390 x 844 pan area | T phone "no sideways page scroll; the pan area starts with the station centered"; T phone "the strip stays visible after scrolling down 600 px" | automated. The scroll test accepts a clamped scroll when the page is short. |
| R16.22 | Map text 11 px or more | T "1440 x 900: ... map text is 11 px or more"; T phone "map text and bubbles are 11 px or more"; `layout.test.ts` (`MAP_FONT * MIN_TOWN_PX / VIEW.w >= 11`) | automated |
| R16.23 | Targets 24 px or more | T "every Kiro is drawn once..." (1440: Kiros, tiles, buildings); T phone "map text and bubbles are 11 px or more; targets are 24 px or more" | automated |
| R16.24 | Tab reaches all, focus ring, Enter and Space | T 1440 and phone Tab tests (6+ tiles, 3 buildings, every Kiro; first stop is a tile or Engineer Kiro; Enter on a building and a Kiro); T Space on agency and production; `palette.test.ts` (focus pairs) | partly automated. Left-to-right order after the sky is not asserted. No test asserts that a focus ring is visible. The tile and Kiro focus colour `#7c3aed` is in `index.css`, not in the palette pairs. Space on tiles and Kiros is not tested. |
| R16.25 | Decorative parts hidden, state not by colour alone | T town test (every `svg[role="img"]` has a non-empty name; houses read the TV state in words); T tower test (tower label); T status test (sign text) | partly automated. No test checks `aria-hidden="true"` on streets, trees, lamp posts, rings or windows. The source has `aria-hidden` on several groups (`TownBuildings.tsx` lines 28, 106, 139, 144; `TownSky.tsx` 8, 31; `Town.tsx` 71, 163), but whether every decorative part is covered was not verified. |
| R16.26 | No flashing, no red | `signal.test.ts` (timing constants); `palette.test.ts` (news glow and news signal are not red). Frame-by-frame count of the drill start: no record | partly automated. The frame-by-frame count was NOT run (manual part of the Check). |
| R16.27 | KiroFigure unchanged, no logos, footer | `source.test.ts` (no `media/` import, no logo or image file name in town files); C "every persona prop is drawn..." (footer notice text); `KiroFigure.test.tsx` | partly automated. `git diff 0177e87^ HEAD` shows no change to `KiroFigure.tsx`, `kiroProps.tsx` or `kiroGhost.ts` (checked by hand, no test does this). The screenshot review in the Check was not done in this pass. |
| R16.28 | Contrast | `palette.test.ts` (every `TEXT_PAIRS` entry); independent check in section 3 | partly automated. Declared pairs pass. The gaps in section 3 are not declared. |
| R16.29 | No new dependency, 15 kB limit | None (no test) | not covered by a test (manual). Checked by hand in section 2: pass. |
| R16.30 | No per-frame JavaScript | `source.test.ts` (no `requestAnimationFrame`, no `setInterval` in the scanned town files) | automated for the scanned files. `RadioTower.tsx`, `StatusStrip.tsx`, `OnAirDock.tsx`, `InfoSheet.tsx` are not scanned (a manual grep found neither call in them). `useChannel.ts`, `useHealth.ts` and `useNow.ts` use `setInterval`; they were not changed since `0177e87^` (git diff shows nothing). |

R16 gaps found (summary):
1. R16.5: the 5 s stop of the rings is only a constant check.
2. R16.6: hex colours in `src/index.css` are not scanned; four town-related components are outside the `Town*.tsx` glob.
3. R16.7 and R16.12: the "cutaway open" and the "bubble, tape, reel, envelope" parts are not tested.
4. R16.9: tape, reel and envelope travel and their reduced-motion behaviour are not tested in e2e.
5. R16.15: production sheet and the station sheet's CM library and "aired n/3" content are not asserted.
6. R16.17: iframe identity check can pass without an iframe; CM state of the sign is not checked.
7. R16.24: reading order after the sky, visible focus ring, Space on tiles and Kiros are not asserted.
8. R16.25: `aria-hidden` on decorative parts has no test.
9. R16.26: the frame-by-frame count was not run.
10. R16.28: roof outline vs roof (2.98), reel edge vs reel (2.56) and tower lamp vs roof-coloured tower body (1.98) are below 3:1 and not declared in `TEXT_PAIRS`. The focus colour `#7c3aed` in `index.css` is not declared either (4.0 to 5.7 by calculation).
11. R16.29: no automated check; the 3i.4 baseline was not stored in a file in the repository.

These gaps are findings only. No follow-up task has been created in this pass.

### 7. Not run or remaining

- `npm run secrets`: not run (no gitleaks). Owner runs it. CI runs the full-history scan.
- VoiceOver for one program and one drill: not run (needs macOS).
- Human keyboard-only session: not done (only the scripted walkthrough in section 4).
- `npm run e2e` against the real local Amplify stack: not run (no Docker).
- `e2e-preview` workflow on the PR preview: not run.
- Frame-by-frame flash count of the drill start (R16.26): not run.
- Screenshot review for R16.27 and a visual check of focus rings: not done.
- Real YouTube playback, real Bedrock replies: not covered (mock backend).
- Decision needed from the owner: whether to open follow-up tasks for the gaps in section 6, and whether the three contrast values below 3:1 matter for those decorative shapes.
