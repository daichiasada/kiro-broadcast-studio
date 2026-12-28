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

## Rooms and Kiros (initial)
| Room | Layer | Kiro | Role |
|---|---|---|---|
| Programming & Ops | Business | Producer Kiro | schedules, CM slots |
| Integration Gateway | Integration | Gateway Kiro | routes feeds, API traffic |
| Master & Infrastructure | Infra/Ops | Ops Kiro | monitoring, scaling, alerts |
| (optional) Master & Infrastructure | Infra/Ops | Engineer Kiro | deploys, rollbacks |

## Buildings (R9)
`BUILDINGS` and `ROOMS` in `catalog.ts`; geometry in `Station.tsx`. Ad Agency and Viewers' Homes (rooms `home1`..`home3`, one Viewer Kiro and one TV each) sit side by side above the Broadcast Station (3 floors). Labels between them show the flow: CM material down to the station, broadcast signal up to the home.
Extra Kiros (CM Creator, Program Creator, 3 Viewers) are normal Kiros in `KIROS`. Their bubbles come from `extras[]` in `shared/events.json` (fixed text); only Producer, Gateway and Ops get Bedrock lines.
On load, any Kiro missing for a guest is seeded, so new Kiros appear for returning guests.
New state `happy` needed migration `allow_happy_state`.

## CM spots (R10)
`shared/updates.json` holds curated items (product, headline, blurb, source URL, asOf). `src/cmSpot.ts` picks items (alternating Kiro/AWS, rotating cursor in localStorage) and builds scenes: 15 s = intro 2 + item 11 + outro 2; 30 s = intro 3 + 3 x 8 + outro 3. `CmPlayer` shows scenes with a CSS progress bar. Event `add_cm_slot` has two `variants`. Payload saved in `events.payload`.
Why curated and not live: external text in a model prompt is a prompt-injection risk, and a feed outage would break the demo. Refresh by hand before submission. Future: a GitHub Action that opens a PR with proposed items from the What's New feed and the Kiro changelog.
Server `/api/react` accepts optional `updateId`, looked up in the same JSON.

## Events
- `Add CM Slot`: Producer works, Gateway works, Ops idles. 
- `Gateway Spike`: Gateway alert, Ops moves to Gateway room and works, Producer watches.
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
