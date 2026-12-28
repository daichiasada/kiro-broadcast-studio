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
| Station: Programming & Ops | Business | Programming (slug `producer`) | decides which CM airs and when; reports to the agency |
| Station: Programming & Ops | Business | Program Creator | makes shows; pauses the show for a break |
| Station: Integration Gateway | Integration | Gateway | receives the CM file; sends the signal out |
| Station: Master & Infrastructure | Infrastructure & Ops | Master Control | plays the CM on air at the scheduled time |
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
1. Agency: CM Creator works (5 s for 15 s CM, 8 s for 30 s CM).
2. Delivery (3.5 s): Gateway receives; a tape animates agency -> station shelf.
3. Station decision (`cmScheduler.ts`, pure and unit-tested): delivered CMs join a library. At each commercial break `pickNext` chooses the least-aired CM, oldest delivery first, skipping the one that just aired. After `MAX_PLAYS` (3) a CM is retired. A delivery does not air by itself: it waits for the next break. The station reaction to a delivery runs as event `add_cm_slot` (Bedrock lines, given the first update id).
4. Airing: `cm_aired` event (with play number), TVs show CM, viewers happy, then idle.
5. Report (3 s): after each airing Programming Kiro sends a report to the agency (envelope animation, label "Airing report"). CM Creator acknowledges and the agency panel lists it. Reports are kept in memory (last 5); the airing itself is already saved as `cm_aired`.
Library, next break and spot are in memory only (a reload drops them). Events are saved.
`useEvents` resets only the Kiros an event touched, so incidents do not disturb a CM on air.
Why curated and not live: external text in a prompt is an injection risk and a feed outage would break the demo. Next step (needs a decision): the server fetches fixed feed URLs, shows titles and links only, never sends them to the model.

## Channel and programs (R12)
`shared/programs.json` lists 3 videos (official Kiro YouTube, 7:40 to 13:21, embedded via youtube-nocookie) and 3 article programs (official AWS and Kiro blogs retold in scenes, 5:15 to 7:00). Sources are limited to official hosts and checked by a unit test.
`src/useChannel.ts` runs the channel: program -> break (one CM from the library, if any) -> next program. Programs rotate in file order (video, article, video, ...), cursor in localStorage. A video ends on the player's "ended" message, with a timer fallback at length + 20 s. An article ends after its scenes (`sceneSeconds` each). "Skip to the next break" ends the current program at once.
Kiro roles: Master Control announces the program on air; Program Creator introduces article programs as the anchor and pauses the show for a break; Programming Kiro announces the break and which CM goes on air.
The channel starts when the station is ready, muted. Each program start is saved as `program_aired` (migration `allow_program_aired_event`).
Embeds use `youtube-nocookie.com` with `rel=0`. If a video fails to load, the channel moves on.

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
