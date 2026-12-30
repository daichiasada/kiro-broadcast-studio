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

## Agent activity viewer (R17)
Spec change: needs owner approval (issue #5). Nothing here is built yet. Open questions Q1 to Q6 are in R17. This spec pull request carries `pause-automerge` until the owner answers.

### Architecture
1. Writers. Client hooks (`useCmPipeline`, `useProduction`, `useChannel`, `useHealth`, `useEvents`) call `record(agentSlug, kind, summary, detail)` from `src/activity.ts` (R17.13). The two Bedrock paths also return a sanitized `trace` (R17.12).
2. Server trace. `/api/cm` and `/api/react` build `trace = { template, params, prompt, reply, latency_ms, tokens, status, error }` from values they already hold (the prompt from `buildCopyPrompt` or `buildPrompt`, the reply text, a timer around the one existing `ConverseCommand`, `res.usage` when present). It is returned on success and on failure (the 502 body gains `trace`). The server never writes the table and holds no admin key (R17.11). `callBedrock` and `callBedrockCm` change from returning text to returning `{ text, usage }`; the injected `generate` and `generateCm` in `app.test.mjs` keep working through a small adapter. The server does not log the trace (R17.21).
3. Pure helper `src/activity.ts`: `buildRows(source, input)` turns hook input or a trace into rows (allowlisted fields, 200 character summary, 1000 character prompt and reply with a `truncated` flag, 2 KB detail), and `redact(text)` from a shared module used by server and client (`shared/redact.mjs`, new file, imported by both). The queue batches inserts at most every 2 s, under the guest's JWT, through the existing `src/backend.ts` client.
4. Store. `public.agent_activity` (below). The client keeps the loaded rows in a small in-app store (`useActivity`), so new rows show at once and a reload reads the table (R17.10).
5. Viewer. `components/ActivityPanel.tsx` (agent list, tabs, rows, disclosure), opened from an "Activity" dock button. It reuses the `InfoSheet` focus rules (R16.16) and is non-modal.
6. Reset. Today the button in `App.tsx` calls `resetGuest()` (`src/guest.ts`, removes the saved login only) and reloads; no guest table is deleted. R17.14 adds one step before it: delete the guest's `agent_activity` rows while still signed in (best effort, 2 s), then `resetGuest()`. Other tables are unchanged. If the delete fails, the 7 day rule removes the rows. The cascade on `owner_id` only helps if the auth user is deleted, which the app never does.

### Data model (sketch for the new migration)
```sql
create table public.agent_activity (
  id         bigint generated always as identity primary key,
  owner_id   text not null default auth.uid() references auth."user"(id) on delete cascade,
  agent_slug text not null,
  kind       text not null check (kind in ('conversation','decision','api_call','llm_prompt','llm_reply','error')),
  ref        text,
  summary    text not null check (char_length(summary) <= 200),
  detail     jsonb not null default '{}' check (octet_length(detail::text) <= 2048),
  source     text not null check (source in ('bedrock','fallback','fixed','system')),
  created_at timestamptz not null default now()
);
create index agent_activity_owner_idx on public.agent_activity (owner_id, created_at desc);
create index agent_activity_agent_idx on public.agent_activity (owner_id, agent_slug, created_at desc);
alter table public.agent_activity enable row level security;
create policy aa_select on public.agent_activity for select to authenticated using ((select auth.uid()) = owner_id);
create policy aa_insert on public.agent_activity for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy aa_delete on public.agent_activity for delete to authenticated using ((select auth.uid()) = owner_id);
grant select, insert, delete on public.agent_activity to authenticated;  -- no update, no anon
-- statement-level AFTER INSERT trigger (security definer, fixed search_path): delete rows older than 7 days for all owners; delete rows beyond the newest 200 per (owner_id, agent_slug) for the inserting owner only
```
The exact SQL, the trigger and the table name follow the style of `20261228062017_create_station_tables.sql` and are final only in task 8.2. The 200 row cap is applied to the inserting guest only. The 7 day rule runs across owners through the `security definer` function, so abandoned and reset guests are cleaned by the next insert of any guest; this is the one place that bypasses RLS and it is reviewed with the migration (task 8.2). Size estimate: about 4 MB per active guest in the worst case, bounded in total by the 7 day rule. `kiro_logs` and `events` stay unchanged; the Conversation tab may join `kiro_logs` for older bubble lines.

### Content per role (R17.2 to R17.6)
| Agent | Conversation tab | Actions tab | Bedrock pair |
|---|---|---|---|
| CM Creator | CM headline and line as written (source badge) | update ids gathered, parse accept or reject with reason, delivery to the station | yes, per CM (`/api/cm`) |
| Program Creator | fixed lines | research, plan, produce, deliver; program id | no |
| Programming | bubble lines | CM and program picks with reason (least aired, fewest plays), airing reports sent | yes, per event (`/api/react`) |
| Gateway | bubble lines | received CM, program or alert; errors | yes, per event |
| Master Control | fixed lines | on-air changes, emergency order at t = 1.5 s, flash cut | no |
| Ops | bubble lines | incident steps, scaling decisions, Bedrock reply or fallback | yes, per event |
| Engineer | fixed lines | deploy-like notices; the view says "No real deploy is shown." | no |
One `/api/react` call yields one prompt and one reply that all three agents share; the viewer shows the pair under each agent and marks it "shared call" with the `ref` of the event. The pair is stored under each of the three agents (about 4 KB more per event, texts of 1000 characters each) so the per-agent cap and the trim never leave a pointer without its target. The `ref` is the same, so the viewer marks it "shared call". Prompt and reply are inserted in one batch; if the cap still removes one half, the viewer shows "Earlier part removed" for the missing half.

### UI layout
- 1024 px and wider: a full-height panel of about 520 px beside the town (the town keeps its aspect and shrinks inside its column; the On-air dock stays mounted, R16.17). Left column 180 px: agent list in four groups. Right: agent name, tabs "Conversation" and "Actions", rows, and the line "Activity of the Kiros in your own station. Nothing here is shared with other guests."
- 390 px: bottom sheet of at most 90% of the height. The agent list is a horizontal row of buttons (24 px targets or more) above the tabs. The page does not scroll sideways.
- Rows: time, speaker, text, source badge (a word: Bedrock, Fallback, Fixed, System). Prompt and reply sit in a `<details>`-style disclosure labelled "Show prompt / reply", closed by default, in a monospace block with wrapping text; a "Shortened" note when cut.
- States: loading, empty (names the trigger), error with Retry, save-failed notice (R17.15, R17.13). New rows use no animation under reduced motion.
- Colours come from the existing palette module; any new pair is added to `TEXT_PAIRS` (R17.18).

### Storage comparison (Q4)
| | Postgres 17 with RLS (chosen) | CloudWatch Logs |
|---|---|---|
| Per-guest access | RLS per row, same as R5 and R6 | none without a proxy that holds broader IAM (permissions gate) |
| Cost | no new service; size capped (R17.9) | new ingest and query cost |
| Local and e2e | works with the local stack and the preview | needs AWS credentials |
| Append only and delete on reset | policies and cascade | retention by log group, no per-guest delete |
| Risk | free-plan database size | prompt bodies in operator logs |

### Factory agents, phase B (not built)
The factory agents run in kiro-cli and Kiro cloud sessions. Their output holds repo content, tool output and possibly secrets, so it never goes into the guest-facing table (Q1). A later owner-only page can read pull request descriptions, issue comments and the daily report from GitHub. It needs its own requirement, its own gate for the new source, and its own redaction review.

### Risks
- Database growth: capped by 200 rows per agent and guest, 2 KB detail, 1000 character texts, and by the 7 day rule across all guests (R17.9). The trim trigger adds work to each insert; batching keeps it to a few inserts per event.
- Prompt leakage: prompts are built from curated data only. `redact` is a backstop, the allowlist is the main control, and the tests list one case per pattern. Raw prompts are visible to the guest by design (Q2).
- Server change: `app/server` is an owner-gated paid path. The trace is additive, adds no Bedrock call, and `app.test.mjs` asserts the call count.
- Owner-gated paths: the migration (with `app/scripts/rls-check.mjs`, a CI-defining path) and the server change ship as separate pull requests (tasks 8.2 and 8.3). The client tasks can merge first because the helper drops rows silently when the table is missing (R17.13).
- Trace size: the response grows by up to about 3 KB per call; acceptable for two low-frequency endpoints.
## Factory status (R17)
Spec change: needs owner approval (issue #11).
- `server/factory.mjs` follows `health.mjs`: `createFactoryReader({ fetchImpl, now, ttlMs = 300000, timeoutMs })` reads the project repository (a constant) through `https://api.github.com` without a token: `/pulls?state=open`, `/issues?labels=kiro&state=open` (entries with `pull_request` are dropped) and `/actions/runs?per_page=10`. Three calls per refresh and a 5 minute cache keep it under 60 requests per hour. An optional `GITHUB_TOKEN` environment variable only raises the limit and is never logged.
- `deriveFactoryState({ prs, issues, runs, now })` is pure and returns `{ state, text, counts, lastActivityAt }` with a fixed text per state. Only counts and timestamps leave the server, never titles. The data source is public GitHub data, so the tile shows what is verifiable. Kiro cloud session status is not shown because there is no verified public API.
- On a 403 or 429 the reader serves the last good value with `stale: true`; with none it throws and the route answers 502. `GET /api/factory` uses the same Bearer guard as `/api/health` and an injectable `readFactory` for tests.

## Before and after screenshots (R18)
Spec change: needs owner approval (issue #33, option (a); the owner approved the work).
- `app/e2e/capture.spec.ts` is a Playwright spec that only runs when `CAPTURE_DIR` is set. It loops over two viewports and the `SCREENS` list and writes `<viewport>-<screen>.png`. Selectors accept the old and the new town markup, so the same script works on production and on a preview.
- `.github/workflows/pr-screenshots.yml` (`workflow_dispatch`: `pr`, `url`, `before_url`, `force`) runs the spec against production and the preview, checks sizes, commits the PNGs to the `screenshots` branch and upserts one PR comment.
- Why the `screenshots` branch and not artifacts: GitHub has no API to upload an image into a comment, and artifacts need a download. The repository is public, so `raw.githubusercontent.com` URLs render in the comment.
- Trade-offs: the branch grows with every run (old runs of the same PR are replaced, other PRs stay; every run's PNGs (up to 20 MB) stay in the branch history, so prune or recreate the branch by hand if it gets big; no prune job until the volume is a problem). The workflow is started by hand or by the factory because the preview URL comes from Amplify; it does not start on its own. The "before" run is soft (`CAPTURE_SOFT=1`): a screen production lacks gets no picture and the comment says "(none / なし)". The spec of the PR head is copied in before capture (same-repo PRs); the capture runs in its own job with a read-only token, and a second job with the write token only checks and publishes the PNGs. The spec sends `?ui=a` by default (`CAPTURE_UI`), so the A/B split does not decide the picture.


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

## Run sheet (R19)
Pure module `src/runSheet.ts`: `buildRunSheet({ programLibrary, cmLibrary, block, nowMs })` returns rows from now to 24:00 JST (`endOfTokyoDay`, fixed UTC+9 offset, no DST). It starts with the program on air, then repeats: a break (`pickNext`, plays counted in a local copy) if a CM is waiting, then a program (`pickProgram`, plays counted in a local copy). Break `offsetMs` is the preceding program length in ms. With no program delivered it returns one stand-by row. `markPreempted` flags the first row while the block is `news`. No storage, no network, no model.
View `components/RunSheet.tsx` is rendered by `StationCard`, so the station sheet shared by designs A and B (`App.tsx` `sheetProps.station`, `variantB/CityShell.tsx`) shows it with no new props. It re-reads the clock every 30 s (minute resolution) and otherwise follows `block` and the libraries. The news-flash rule is the constant `NEWS_FLASH_RULE`.
Follow-ups (not built): "late" marker (needs a planned start), per-company views, stored history (would need a migration and an approval).
