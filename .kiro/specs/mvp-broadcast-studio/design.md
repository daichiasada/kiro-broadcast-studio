# Design: MVP

## Architecture
Browser (React/Vite/Tailwind, SVG) -> Amplify backend (Data API + Auth) and Node API (`/api/*`, Hono) -> Amazon Bedrock (Nova).
The Node API forwards the user's JWT to the Data API, so RLS applies. No admin key on the server.

## Guest mode (R6)
Gen 3 auth has no documented anonymous sign-in. Approach:
1. On first visit, generate `guest-<uuid>@guest.example.com` and a random password. Store both in `localStorage`.
2. Call `auth.signUp.email` (email verification stays off, `autoSignIn` on). Visitor never sees a form.
3. Return visit: `signIn.email` with stored credentials.
4. Optional "Reset my station" button creates a fresh guest.
Config: `backend.auth.emailAndPassword.enabled = true`. Verified locally: Better Auth accepts these addresses, no verification needed.
Risk: sign-up rate limits and abuse. Mitigate with WAF defaults and a cleanup policy for old guests.

## Data model (migrations/)
All tables: `owner_id text not null default auth.uid() references auth."user"(id) on delete cascade`, RLS enabled, policies `owner_id = (select auth.uid())`, grants to `authenticated` only.
- `kiros(id, owner_id, slug, name, role, layer, room, state, x, y, updated_at)`: state in idle|move|work|alert.
- `events(id, owner_id, type, payload jsonb, created_at)`.
- `kiro_logs(id, owner_id, event_id, kiro_slug, message, source, created_at)`: source = bedrock|fallback.
Static catalog (Kiro roles, rooms, event definitions) lives in code, not DB. First load seeds `kiros` for the guest.

## Roles (R11)
| Place | Layer | Kiro | Owns |
|---|---|---|---|
| The Cloud (outside) | Platform | Engineer | builds and deploys the whole world; no part in the broadcast chain |
| Ad Agency | Business | CM Creator | gathers news, makes the CM, receives airing reports |
| Production Company | Business | Program Creator | researches, plans, makes and delivers programs; receives program reports |
| Station: Programming & Ops | Business | Programming (slug `producer`) | decides which program and which CM airs and when; reports back to agency and production company |
| Station: Integration Gateway | Integration | Gateway | receives CM files, programs and outside alerts (AWS Health); sends the signal out |
| Station: Master & Infrastructure | Infrastructure & Ops | Master Control | plays programs and CMs on air; orders emergency news flashes |
| Station: Master & Infrastructure | Infrastructure & Ops | Ops | monitors, scales, handles incidents |
| Viewers' Homes | Audience | Viewer x3 | watch; show the effect of CMs and incidents |
Slugs are unchanged where a Kiro was renamed (`producer`), so existing guest rows keep working. `engineer` moves to room `cloud`: on load, rows whose room differs from home are reset to home.
Engineer sits in the sky band drawn above the buildings (`SKY_H`), with the speech bubble to the side.
Scenes that share a Kiro use `setIf`: a scene resets a Kiro only if it is still in the state that scene set.

## Buildings (R9)
`BUILDINGS` and `ROOMS` in `catalog.ts`; geometry in `Station.tsx`. Ad Agency and Viewers' Homes (rooms `home1`..`home3`, one Viewer Kiro and one TV each) sit side by side above the Broadcast Station (3 floors). Labels between them show the flow: CM material down to the station, broadcast signal up to the home.
Extra Kiros (CM Creator, Program Creator, 3 Viewers) are normal Kiros in `KIROS`. Their bubbles come from `extras[]` in `shared/events.json` (fixed text); only Producer, Gateway and Ops get Bedrock lines.
On load, any Kiro missing for a guest is seeded, so new Kiros appear for returning guests.
New state `happy` needed migration `allow_happy_state`.

## CM supply chain (R10)
`shared/updates.json`: curated items (product, headline, blurb, source, asOf). `src/cmSpot.ts` picks items (alternating Kiro/AWS, cursor in localStorage) and builds scenes (15 s = 2+11+2, 30 s = 3+3x8+3).
`src/useCmPipeline.ts` owns the flow. All times are compressed for the demo.
1. Agency agent, started by a timer (first run 20 s after the station is ready, then every 5 minutes; a demo button runs it now). If 4 or more CMs wait in the station, the run is skipped. Steps: gather (3 s, the next 3 curated updates, cursor in localStorage), write (the script, one Bedrock call via `POST /api/cm`, 8 s limit), produce (2 s: the 15 s version uses the first update, the 30 s version uses all three), deliver (3.5 s: Gateway receives, a tape animates agency -> station shelf, both versions join the library).
   `server/cmCopy.mjs` builds the prompt from curated updates looked up by id, and `parseCopy` accepts the answer only if ids and order match, lengths fit (headline 40, line 130), there are no links or markup, and every number in the copy exists in the source text. Otherwise the client keeps the curated text. The tile for Bedrock follows the source.
3. Station decision (`cmScheduler.ts`, pure and unit-tested): delivered CMs join a library. At each commercial break `pickNext` chooses the least-aired CM, oldest delivery first, skipping the one that just aired. After `MAX_PLAYS` (3) a CM is retired. A delivery does not air by itself: it waits for the next break. The station reaction to a delivery runs as event `add_cm_slot` (Bedrock lines, given the first update id).
4. Airing: `cm_aired` event (with play number), TVs show CM, viewers happy, then idle.
5. Report (3 s): after each airing Programming Kiro sends a report to the agency (envelope animation, label "Airing report"). CM Creator acknowledges and the agency panel lists it. Reports are kept in memory (last 5); the airing itself is already saved as `cm_aired`.
Library, next break and spot are in memory only (a reload drops them). Events are saved.
`useEvents` resets only the Kiros an event touched, so incidents do not disturb a CM on air.
Why curated and not live: external text in a prompt is an injection risk and a feed outage would break the demo. Next step (needs a decision): the server fetches fixed feed URLs, shows titles and links only, never sends them to the model.

## Production company, channel and programs (R12)
Layout (top to bottom): sky with the Engineer; row of Ad Agency and Production Company; Broadcast Station (3 floors); Viewers' Homes (3 rooms). Labels between buildings show the flows: CM material, program reel, airing reports, broadcast signal.
`shared/programs.json` is the production company's catalogue: 3 videos (official Kiro YouTube, 7:40 to 13:21, embedded via youtube-nocookie) and 3 talk programs (official AWS and Kiro blogs retold in scenes, 5:15 to 7:00). Hosts are limited to official ones and checked by a unit test. "Research" is a simulation over this curated catalogue in the MVP.
`src/useProduction.ts` runs the production company on its own: research (3 s), plan (2 s), produce (video 2 s, talk 4 s), deliver (3 s, reel animation, Gateway receives), then pause 25 s and start the next, until the catalogue is delivered. Order starts at a cursor kept in localStorage. Delivered programs form the program library (`plays` count). After each airing the station sends a report back (envelope).
`src/programScheduler.ts` (pure, unit-tested): `pickProgram` and `planNext`: fewest plays first, then a different kind from the last one, then oldest delivery, never the program that just aired when another exists. No retirement: programs rerun.
`src/useChannel.ts`: program -> break (one CM, if any) -> next program, picking from the library. With an empty library it shows PLEASE STAND BY and starts when the first program arrives. A video ends on the player's "ended" message, with a timer fallback at length + 20 s. A talk ends after its scenes. "Skip to the next break" ends the current program at once.
Kiro roles on air: Programming Kiro announces its pick; Master Control announces the program on air; Program Creator is happy when the show airs and receives the report.
Each delivery is saved as `program_delivered` and each airing as `program_aired` (migrations `allow_program_aired_event`, `allow_program_delivered_event`). Embeds use `youtube-nocookie.com` with `rel=0`. If a video fails to load, the channel moves on.

## Breaking news (R13)
`server/health.mjs` fetches `https://health.aws.amazon.com/public/currentevents` (public JSON, UTF-16 with a BOM; the same data the AWS Health Dashboard shows without sign-in). It decodes, limits size (2 MB) and time (5 s), keeps at most 50 events, and maps each to `{id, regionCode, regionName, service, serviceName, summary, headline, message, level, startedAt}` with control characters stripped and lengths capped. `GET /api/health` needs a signed-in guest, caches 60 s and returns that list. Risk: the endpoint is the dashboard's own, not a documented API. On failure the beacon shows offline and the drill still works.
`src/useHealth.ts` polls every 60 s. A new open event whose Region is `ap-northeast-1` calls the channel's `interrupt`. `HOME_REGION` is the Region the app runs in.
`useChannel.interrupt` first runs the order chain on a timeline that regular timers cannot cancel: t=0 Gateway receives the alert (`onAlert`), t=1.5 s Master Control orders the flash (`onOrder`), t=3.2 s the cut happens. While the order is pending, a second alert is ignored. The cut stops the current block (program: `cancelAired` undoes the play count; break: `cancelBreak` stops the spot), shows block `news` (3 scenes of 10 s), calls `onStart` (Programming follows the order, Ops checks impact, viewers react). At the end `onEnd` has Master Control announce all clear and hand the channel back, and `next()` picks the next program as usual. Events from other Regions only feed the beacon and a short list.
Why not Bedrock: the news text comes from outside, so it never goes into a prompt. Kiro lines are fixed.
Alert look: red frame pulsing at 1 Hz at most, static under `prefers-reduced-motion`. Saved as `news_flash` (migration `allow_news_flash_event`).

## The Cloud: AWS service map (R14)
`src/awsServices.ts` holds the 6 tiles (id, name, what it does here, where you see it, official doc link) and `serviceTiles()`, a pure function that turns the app state (beacon state, last reply source) into tile states. The sky band is taller (`SKY_H`) so a row of tiles sits under the Engineer Kiro. The AWS Health tile replaces the old separate beacon. Tiles are keyboard-focusable SVG buttons; selecting one shows a service card in the info panel (selection id `svc:<id>`).
`useEvents` exposes `lastSource` (bedrock or fallback) for the Bedrock tile.
Not listed on purpose: anything the app does not use (for example Lambda, S3). Add a tile only when the code uses the service.

## Kiro personas (R15)
Files and functions:
- `src/persona.ts` (types and pure helpers, no React): `PropId`, `HabitId`, `Persona { props: PropId[]; accent: string; habit: HabitId; smallTalk: string[] }`, `PROP_IDS`, `HABIT_IDS`, `personaLine(def)`, `PROP_PHRASE` and `HABIT_PHRASE` (the words used by `personaLine`; `PropDef` in `kiroProps.tsx` does not repeat them). `KiroDef` in `catalog.ts` gets a required `persona` field, so a new Kiro without one fails the typecheck. `KiroDef.color` stays; the art no longer reads it.
- `src/components/kiroProps.tsx`: `PROP_REGISTRY: Record<PropId, PropDef>`, `PropDef { id; anchor: keyof GHOST_ANCHORS; offset: [dx, dy]; layer: 'back' | 'front'; draw(accent, pose) }`, where `pose` is `{ dx, dy, rot }`. The figure moves the prop to `anchor + offset + (dx, dy)`; the prop applies `rot` itself, so the headset turns only its microphone and the clapper only its top stick. Glasses draw no lens fill, so the eyes stay black. The helmet is a low dome (its top stays inside the sky band over the Engineer). Each prop draws `<g data-prop={id} aria-hidden="true">`, accent fill, outline `#1f2937`.
- `src/components/kiroExpressions.ts` (pure): `eyeShape(state, blinking)` returns `normal | focused | happy | wide | closed` plus the ellipse or arc for each eye, derived from `GHOST_EYES`; `habitPose(habit, t)` returns `{ eyeDx, eyeDy, props: Partial<Record<PropId, { dx, dy, rot }>> }` for `t` in 0..1, neutral at 0 and 1.
- `src/components/KiroFigure.tsx` (pure art, Remotion-safe): props `{ persona, state, blinking, habit?, habitT?, selected? }`. Draw order: shadow, back props, body (fill `GHOST_BODY` `#ffffff`; stroke `GHOST_OUTLINE`, the outer contour only, `#1f2937` 2 or `#4c1d95` 4 when selected, because the trace also holds two zero-size eye sub-paths that leave dots when stroked), eyes (`#000000`), front props. Attributes `data-eyes`, `data-habit`. Inline SVG attributes only; imports only `kiroGhost.ts`, `kiroProps.tsx`, `kiroExpressions.ts` and types.
- `src/components/KiroCharacter.tsx` keeps the button wrapper, `aria-label`, `kiro kiro-<state>` classes, the `.kiro-body` motion group and the state badges, and puts `KiroFigure` inside `.kiro-body`. New props: `slug` (rendered as `data-kiro`), `persona`, `blinking`, `habit`, `habitT`. Station passes them from `KIROS` and `useAlive`.
- `src/ambient.ts` (pure, unit-tested): `nextBlinkMs(rng)` 2500..6000, `nextHabitMs(rng)` 10000..25000, `nextAmbientMs(rng)` 12000..25000, `pickAmbient({ kiros, bubbles, states, quiet, lastLine }, rng)` returning `{ slug, line } | null`, `bubbleFor(slug, bubbles, ambient)` (event bubble wins).
- `src/useReducedMotion.ts`: `matchMedia('(prefers-reduced-motion: reduce)')` with a change listener.
- `src/useAlive.ts`: `useAlive({ ready, states, bubbles, quiet, reducedMotion })` returns `{ blinking: Record<slug, boolean>, habit: { slug, id, t } | null, ambient: { slug, line } | null }`. Only timers in one list cleared on unmount; it never calls `setKiro` and never writes to the backend.
- `App.tsx`: `quiet` is true from `channel.interrupt` until 5 s after `onEnd` (the all-clear bubble). If `useChannel` does not expose that window today, add `channel.emergencyActive` there. Ambient bubbles render in the existing `foreignObject` with `data-ambient="true"`, `aria-live="off"` and no `role`.
- `InfoPanel.tsx` adds `personaLine(k)` under the role. `src/brand.ts` holds `KIRO_TRADEMARK_NOTICE` for the footer.

Personas (accent on props only; habit runs only when idle):
| Kiro (slug) | Props | Accent | Habit |
|---|---|---|---|
| Programming (`producer`) | clipboard, glasses | `#7c3aed` | `check-clipboard`: looks down at the clipboard |
| Gateway (`gateway`) | antenna, parcel | `#0891b2` | `tune-antenna`: antenna sways, eyes look up |
| Ops (`ops`) | magnifier | `#15803d` | `look-around`: eyes glance left, then right |
| Master Control (`master_control`) | headset | `#ea580c` | `adjust-headset`: the mic tilts and settles |
| Engineer (`engineer`) | safety helmet, wrench | `#2563eb` | `turn-wrench`: a quarter turn and back |
| CM Creator (`cm_creator`) | beret, paint brush | `#e11d48` | `brush-stroke`: one stroke in the air |
| Program Creator (`program_creator`) | director's cap, film clapper | `#c026d3` | `clap`: the clapper closes once |
| Viewer (`viewer1`) | popcorn | `#dc2626` | `munch`: the bucket lifts to the face |
| Viewer (`viewer2`) | remote control | `#4f46e5` | `click-remote`: the remote points at the TV |
| Viewer (`viewer3`) | cushion | `#d97706` | `hug-cushion`: the cushion squeezes |
Ops gets only the magnifier so it does not wear the same hat as Engineer. Example small-talk lines (final lines pass the reader test): Master Control "Feed looks steady. I like steady."; Viewer 1 "More popcorn before the next show."

Trade-offs chosen:
- One pure `KiroFigure` driven by `habitT`, instead of CSS keyframes for habits. Remotion can then render any frame from the same code, and the app and the videos cannot drift apart. Cost: the app steps `habitT` every 100 ms for 1.2 s, and each blink re-renders the station twice (about five renders per second for 10 Kiros). One habit at a time world-wide keeps it small. If profiling shows jank, move the alive state into a context read only by `KiroCharacter`; do not switch to CSS.
- Accent colours are free to be light, and a dark `#1f2937` outline on every prop gives the 3:1 shape contrast (WCAG 1.4.11) instead of forcing dark accents. The persona line in the info panel gives the same information as text.
- Personas sit in `catalog.ts` next to the slug, so data and slug cannot drift. The types live in `persona.ts`, which has no React or hook imports, so `media/` can import it later.
- Ambient bubbles are kept apart from `bubbles` (a separate `ambient` value), so the existing `say(slug, null)` timers never clear or overwrite them by accident, and an event bubble always wins.
- Ambient bubbles are not announced to screen readers: they are chatter, and a live region every 12 to 25 s would drown out real events.
Not in scope: `media/` importing the figure (later task; check that `media` React 19 and the app React version both render it), a pause control for idle motion (see open question in tasks).

## Kiro Town (R16)
Spec change: approved by the owner with the answers to Q1-Q5 in R16 (issue #16). The sign reads "Kiro World Station".

### Layout (SVG units, `src/town/layout.ts`)
One view box of 1200 x 720. Everything in it is pure data with unit tests.
| Area | Box (x, y, w, h) | Contents |
|---|---|---|
| Sky band | 0, 0, 1200, 180 | clouds, Engineer Kiro on a cloud (center), six tiles of 185 x 56 in one row at y 116 |
| Ad Agency block | 30, 250, 240, 190 | one building, CM Creator Kiro at a window, door on the vertical street |
| Production Company block | 30, 470, 240, 180 | one building, Program Creator Kiro at a window, door on the vertical street |
| Street (vertical) | 290, 230, 40, 470 | deliveries from both blocks to the station door |
| Broadcast Station | 350, 230, 420, 420 | three glass floors of 130 (Programming, Gateway, Master & Infra), shelves, sign "Kiro World Station" and an "On air" sign above the TV station, radio tower from the roof (x 560) up to y 40 |
| Street (vertical) | 790, 230, 40, 470 | signal side; trees and lamp posts |
| Residential area | 850, 470, 330, 180 | three houses of about 105 wide, each with window, Viewer Kiro, TV glow, roof antenna |
| Park | 850, 250, 330, 190 | trees, a bench (decorative) |
| Main street | 0, 660, 1200, 40 | sidewalk, lamp posts |
- Kiros are scaled to fit their window (`KIRO_SCALE` about 0.6 in the town). Each has a home spot (`KIRO_SPOT[slug]`) and each station floor has visit spots (`VISIT_SPOT[room][i]`), replacing `ROOM_RECT`, `homeX` use and `offsetIn` in today's `Station.tsx`.
- `DOORS`, `STREETS` and `DELIVERY` (agency door to station door, production door to station door) are straight segments on the vertical street, so CSS `transform` transitions follow a street with no path code. Kiros walking the deliveries stays backlog A3.
- Text constants: `MAP_FONT` 18 units, `MIN_TOWN_PX` 780. At 780 CSS px the scale is 0.65, so 18 units give 11.7 px (R16.22). Today's map uses 9 to 16 units at a 900-unit width, which is why phone text was about 7 px.

### Rendering
- `components/Town.tsx` replaces the body of `Station.tsx` and keeps its props. `Station.tsx` stays as a thin re-export for one task, so App and tests change in small steps, and is removed in 3i.9. Parts: `TownSky.tsx` (tiles, clouds), `TownBuildings.tsx` (blocks, facades, floors, houses), `RadioTower.tsx` (tower and rings). `KiroCharacter` and `KiroFigure` are reused unchanged inside a scale group.
- Camera: one `<g data-camera>` wraps the whole map. A cutaway sets a CSS `transform` (translate and scale from `CUTAWAY_VIEW[building]`) with a 350 ms transition; reduced motion sets `transition: none`. The facade group (`[data-facade]`) fades and the floor labels (name, "Layer: …") appear only while that building is open. Kiros, bubbles, tapes, reels and envelopes are always rendered once, in the same place in the tree.
- Signal: `signalOf(block, spotPlaying)` in `src/town/signal.ts` returns `on | news | off`. `RadioTower` draws three ring arcs toward the antennas. A change to `on` or `news` remounts the ring group by key, which restarts the CSS animation `ring-out` (2.5 s, two iterations = 5 s, then static rings). A change to `news` also sets `data-flicker` for `FLICKER_MS` (1000 ms; one `opacity` 1 → 0 → 1 step). Under `prefers-reduced-motion: reduce` both animations are `none` (rule in `index.css`).
- Palette: `src/town/palette.ts` exports named tokens (`sky`, `ground`, `street`, `sidewalk`, `building.agency`, `building.production`, `building.station`, `house`, `window`, `tvGlow.show|cm|standby|news`, `signal`, `text`, `outline`, `focus`), a `TEXT_PAIRS` list and a pure `contrastRatio(a, b)`. A1 day and night can later swap the token set; nothing reads a hex value elsewhere.

### Information on demand
- `src/town/status.ts` (pure): `statusLines({ block, spot, upNext, job, prodJob })` returns the three strip lines of 60 characters or fewer. `components/StatusStrip.tsx` renders them with the "Watch" button; `sticky top-0` on narrow screens. Only the "On air" line is `aria-live="polite"`; the agency and production phrases are not live, so screen readers are not flooded every few seconds.
- `components/InfoSheet.tsx`: one sheet for every selection id. Kiro and `svc:` ids reuse `InfoPanel`. New ids `bld:agency`, `bld:production`, `bld:station` render `AgencyCard`, `ProductionCard` and `StationCard`. These are today's `CmPanel` sections moved as they are, plus the station log from `EventPanel`. `CmPanel.tsx` is deleted once its sections have moved. Desktop: a fixed panel of 380 px over the right edge of the town. Narrow: a bottom sheet with `max-height: 70vh`. It is non-modal (the world keeps running). Focus goes to its heading, and Esc returns focus to the opener.
- `components/OnAirDock.tsx` wraps `OnAir` (`data-onair`, `id="on-air"`). It is never unmounted and never `display: none`. "Watch" and the "On air" sign above the TV station call `focusOnAir()`. The sign only displays the on-air state in words; the player stays here (scroll into view, focus the dock heading).
- `EventPanel` keeps the demo buttons with the same names in one row under the strip. The station log and the AWS Health list move to the station sheet and the AWS Health tile card.

### Page layout
- 1024 px and wider: header (one line) - strip - demo row - [town | On-air dock 360 px]. The town's height is capped at `calc(100vh - 170px)` and keeps its aspect ratio. At 1440 x 900 the town is about 1030 px wide (scale 0.86, text about 15 px).
- Narrower: header - sticky strip - demo row - `[data-town-pan]` (`overflow-x: auto`, town at `MIN_TOWN_PX`, `scrollLeft` set once so the station is centered) - On-air dock - footer. Pinch zoom is the browser's own (Q4).
- Footer keeps the guest note, "Start with a fresh station" and `KIRO_TRADEMARK_NOTICE`.

### Trade-offs chosen
- One SVG with a camera group, rather than a separate cutaway component or modal. Every Kiro, bubble, tape and envelope stays one element. State, CSS transitions, `setIf` scenes and the test hooks keep working, and nothing is drawn twice. Cost: elements outside the open building stay in the tab order. So focus moving outside the building closes the cutaway (R16.11) instead of trapping focus with `inert`, whose support on SVG elements is not reliable.
- Kiros are always drawn at windows, rather than only inside the cutaway. R2 ("show every Kiro") and the e2e hooks then work without opening anything. Cost: small figures in the town, so tap targets get a transparent hit rectangle of at least 40 units (26 CSS px at the phone scale).
- A pan area at a fixed minimum width, rather than fit-to-width with custom pinch code. Fit-to-width is what gave 7 px text. Custom pinch needs gesture code or a library (owner gate). Cost: a phone shows about half the town at once; the strip and the "Watch" button cover what is on air.
- The player is always mounted in a dock, rather than opened on demand. Unmounting the iframe would stop the YouTube video and the "ended" message that `useChannel` uses to end a video program (R12).
- A 5 s ring burst, then static rings, rather than endless rings (Q2). This meets WCAG 2.2.2 without the pause control the owner dropped, and keeps per-frame work at zero.
- Straight street segments for deliveries, rather than CSS `offset-path`. The current transitions stay as they are, and the timing constants and tests stay valid.

### Unchanged on purpose
- No AWS architecture change. The app stays a static Amplify frontend plus the `/api` server; no new AWS service, API or cost. The AWS Health tile and the news trigger still use the public AWS Health Dashboard, which needs no sign-in or AWS account (https://docs.aws.amazon.com/health/latest/ug/aws-health-dashboard-status.html, read 2026-12-29 through the AWS MCP Server).
- No AWS logo or service icon: tiles stay text (factory gate). No Kiro logo in the town; characters follow `brand.md` decision 2.

## Run sheet (R17)
**Spec change: needs owner approval.** The run sheet is a plan, kept apart from the as-run events (`broadcast-programming-asrun.md`).

### Data model
Table `run_sheets(id bigint identity, owner_id text default auth.uid() references auth."user"(id) on delete cascade, day date, version int, slots jsonb, created_at timestamptz)`, `unique (owner_id, day, version)`, index `(owner_id, day desc, version desc)`. RLS as for `events`: select and insert for `authenticated` where `(select auth.uid()) = owner_id`, with `grant select, insert on run_sheets to authenticated`; no update, no delete policy or grant (delete only through cascade). One forward-only migration, written in the implementing task, not in this spec change. The repo-root `migrations/` mirror is refreshed with `npm run migrations:sync`.
`slots` is an array of rows, all times in epoch ms plus a JST label made at render time:
- `{ kind: 'program', startMs, programId, title, lengthMs }`
- `{ kind: 'break', startMs, cmId, title, lengthMs, offsetMs, programId }` (a break always follows a program, as in R10 and R12, so `offsetMs` is the length of `programId`; kept for a later ad-insertion mapping; `title` is the first update title in the CM's `items`)
- `{ kind: 'standby', startMs, reason: 'no-program' | 'resuming', lengthMs }`
The sheet runs from the build time to 24:00 JST. Slots before the first build do not exist (R17.1, Q6).
The news-flash rule is a constant string in the view, not a row.

### Pure module `src/runSheet.ts`
- `buildRunSheet(day, library, cms, lastAired, nowMs, previous?)`: walks the day from `max(day start, nowMs)`, calling `planNext` and `pickNext` (no new rules) and simulating plays so a CM that reaches `MAX_PLAYS` drops out. `previous` supplies the past slots, which are copied unchanged. Returns `{ day, version, slots }`.
- `dueForBuild(nowMs, existing)`: true when it is past the daily time (default 06:00 JST) and today has no sheet, using `Intl` with `Asia/Tokyo` (no new library).
- `currentSlot(sheet, block, nowMs)`: the row that matches the live block. For the `news` block it returns none; the cut row is reported afterwards as `pre-empted`.
- `diffAgainstAsRun(sheet, events)`: returns `Discrepancy[]` (`pre-empted`, `late`, `skipped`, `unplanned`). Pure, never mutates its input. Inputs are `cm_aired`, `program_aired`, `program_delivered` and `news_flash` events; as-run time is `created_at`. CMs match by a new `cm_id` payload field on `cm_aired`; `news_flash` gets `cut` and `cm_id`. These are additive payload fields, no new event type (R17.7). `pre-empted` wins over `skipped`; a late delivery uses `program_delivered`.
- Tests in `runSheet.test.ts` first (R17.1 to R17.4, R17.15, R17.16).

### Hook `src/useRunSheet.ts`
Loads today's latest version for the signed-in guest, builds and inserts one when `dueForBuild` or when a `program_delivered` or `add_cm_slot` event arrives (nothing subscribes to events today, so the trigger is explicit: `useProduction` and `useCmPipeline` each take an optional `onRunSheetChange` callback, called after the `program_delivered` insert at `useProduction.ts:93` and after `add_cm_slot` at `useCmPipeline.ts:261`, and `App` wires both to the hook's `refresh()`, which re-reads the events and rebuilds the version; a missed call leaves a stale version, so `refresh()` also runs on mount and once a minute), and exposes `{ sheet, discrepancies }`. Those hooks only insert events, so this hook adds the first select on `events`: the signed-in guest's rows for the Tokyo day, filtered by `created_at` and type, using the existing events index (R17.19). On failure the plan still shows, with "As-run not available" and no `skipped` labels. Insert failures are shown as a short error line and retried on the next trigger; the sheet in memory still works.

### Where it plugs in
- `useChannel` never reads the plan (R17.17), but it gains two additive things for the as-run record. In the `cut` step it adds `cut` (`program` or `break`, from the current `Block`) to the `news_flash` payload (`useChannel.ts:166`). A `break` block carries no CM id, so the `Emergency` interface gets one read-only member, `currentCmId(): string | null`, which `App` wires to the CM on air (`spot.cmId` in `useCmPipeline`). `cut` reads it before `cancelBreak()` and adds `cm_id` to the payload. `useCmPipeline` adds `cm_id` (`cm.id`) to `cm_aired` (`useCmPipeline.ts:164`). `App` also passes the current `Block` (already exposed) to the view. Existing tests of these two hooks are expected to change only by the extra payload fields.
- The station info sheet (R16.15) gets a "Run sheet" section. The view is a component under `src/components/` rendered inside the same sheet shell, so focus handling, Esc and the bottom-sheet layout of R16.16 are reused.
- Copy lives in one constants file so the wording test (R17.13) can read it.

### RLS and guests
Guests are real Better Auth users (`guest.ts`, R6), so owner RLS gives each guest their own sheets with no extra code. `scripts/rls-check.mjs` gets one more table.

### Alternatives considered
- Build once a day only, versus rebuild on change. Daily only is simplest and matches how a real day plan is issued, but a CM added at noon would not appear. Chosen: daily build plus a new version on `program_delivered` or `add_cm_slot`. Cost: more rows (about a few per guest per day) and a version number for the owner to understand.
- AI-written sheet (Bedrock) versus deterministic. A model could add colour text, but the sheet must match `planNext` and `pickNext` exactly, would cost calls, and would need output validation. Chosen: deterministic, no Bedrock. Cost: no generated commentary.
- Compute on the fly with no table. No storage, no migration, but no version history and the plan would drift as the library changes, which blurs plan and as-run. Chosen: store, because the owner asked for a daily sheet with versions.
- Store discrepancies in the table. Rejected: it would mix plan and as-run. They are computed on read from events.
- A "news" row at a fixed time. Rejected: a news flash cannot be predicted (R13), so it is a rule.

### Trade-offs
The forecast is only as good as the library at build time, so later versions exist. Simulated plays assume every planned CM airs; the discrepancy view shows where reality differed. Events are read per day with the existing `events` index.

## Events
- `Add CM Slot`: Programming works, Gateway works, Ops idles. 
- `Gateway Spike`: Gateway alert, Ops moves to Gateway room and works, Programming watches. Master Control stands by on the backup feed.
- Add 1-2 more later (e.g. `Deploy Release`) only if time permits.
Flow: click -> insert `events` row -> client starts animations -> `POST /api/react` -> Bedrock returns JSON `{kiro_slug, message, new_state}[]` -> insert `kiro_logs`, update `kiros`, show bubbles.
Fallback: 8s timeout or invalid JSON -> canned lines from a static table, `source = fallback`.

## Bedrock
Connected as an Amplify integration pinned to one Nova model. Prompt: system prompt fixes persona, English only, max 25 words per bubble, JSON output. Input is only the event type and Kiro catalog (no user free text in MVP, which limits prompt injection). Validate the output against a schema.

## Animation
Kiro state machine in `src/state/`. SVG sprites with CSS transforms for move and work loops. Respect `prefers-reduced-motion`.
Character art is `KiroFigure` (R15): CSS motion stays on the `.kiro-body` wrapper only; blinks and habits come in as props.

## Sleep handling
Backend sleeps after 5 min idle and is paused after 7 days idle on free plan. UI shows a "Waking up the studio..." state on first request with retry. Before judging, check the app and run `aws amplifygen3 backend resume` if paused. Add a README note.

## Testing
Vitest for state machine and fallback. A script like the article's RLS check: two guests, own=1, other=0, anon=0.
