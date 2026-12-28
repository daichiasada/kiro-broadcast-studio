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

## Sleep handling
Backend sleeps after 5 min idle and is paused after 7 days idle on free plan. UI shows a "Waking up the studio..." state on first request with retry. Before judging, check the app and run `aws amplifygen3 backend resume` if paused. Add a README note.

## Testing
Vitest for state machine and fallback. A script like the article's RLS check: two guests, own=1, other=0, anon=0.
