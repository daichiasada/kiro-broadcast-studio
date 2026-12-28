# Backlog: a world where Kiros are alive (ideas, not approved yet)

Status: ideas for later. Each one becomes a requirement (R16 and up) only when the owner picks it.
To start one: `./factory.sh "Plan backlog idea A<n> from .kiro/specs/backlog/alive-world.md"`. The planner turns it into EARS criteria and tasks.
Factory loop (issue #6): the workflow `factory-loop` picks the first unused row below (no issue or PR mentions `backlog A<n>`, and its `Needs` ideas are merged), then opens a bilingual issue from that idea's section with `Spec reference: backlog A<n>`; Kiro writes the EARS spec from "Rough criteria". Spec change: needs owner approval. See `.kiro/steering/factory-loop.md`.
Builds on R15 (personas, props, blinking, habits, small talk). All ideas follow `brand.md` (characters), `edu-accessibility.md` (motion, flashes, reduced motion) and `edu-writing-style.md` (lines).

| Id | Idea | Effort | Needs |
|---|---|---|---|
| A1 | Day and night in Tokyo time | S | R15 |
| A2 | Shift change and a break room | M | A1 |
| A3 | Kiros walk the deliveries | M | R15 |
| A4 | Kiro-to-Kiro chats | S | R15 |
| A5 | Viewer tastes and an audience meter that feeds Programming | M | R15 |
| A6 | Each Kiro's diary of today | M | R15 |
| A7 | Energy and mood | S | R15 |
| A8 | Kiros notice the visitor | S | R15 |
| A9 | Seasons and calendar props | S | R15 |
| A10 | Engineer Kiro ships real releases | M | R15 |
| A11 | Milestones and small celebrations | S | A6 |
| A12 | Shareable "station diary" card | M | A6, media/ |

---

## A1 Day and night in Tokyo time
- What the visitor sees: the sky band and building windows follow the time in Tokyo (Asia/Tokyo). At night the homes turn their lights on, viewers yawn now and then, and the station keeps working.
- Why it feels alive: the world has its own clock, like a real station that never sleeps.
- Notes: pure function `skyFor(date)` (dawn, day, evening, night) with unit tests. Gradual colour change only; no flicker. Reduced motion: switch without transition.
- Rough criteria: WHEN the Tokyo hour changes THEN the sky and window colours SHALL match the time of day. The colour change SHALL take at least 10 s and never alternate.
- Risks: none (local clock, no data).

## A2 Shift change and a break room
- What the visitor sees: a small break room (coffee machine) on a station floor. Idle Kiros sometimes walk there for a short break. At set Tokyo times a night-shift Kiro waves to the day-shift Kiro and takes over.
- Why: Kiros have a routine, not only reactions.
- Notes: new room in `ROOMS` and layout in `Station.tsx`. Breaks never start during a break, a CM or breaking news; a Kiro on break comes back at once when its job is needed. Visual only (R15.17 style: no saved state).
- Rough criteria: WHILE a Kiro is needed by an event THEN it SHALL NOT be on break.
- Risks: layout crowding; check the station still fits on a laptop screen.

## A3 Kiros walk the deliveries
- What the visitor sees: instead of a tape or reel flying, Gateway Kiro (or a courier role) carries the CM tape from the ad agency and the reel from the production company, walking along a path and an elevator in the station. Reports go back the same way.
- Why: movement with a purpose makes the supply chain visible.
- Notes: a path graph (doors, elevator) and `walkTo(path)` with `move` state. Timing must stay within today's delivery times (3 to 3.5 s) or the scheduler constants move together.
- Rough criteria: WHEN a CM is delivered THEN a Kiro SHALL carry it from the agency to the CM shelf before it joins the library.
- Risks: timing changes in `useCmPipeline` and `useProduction`; e2e timeouts need care.

## A4 Kiro-to-Kiro chats
- What the visitor sees: two idle Kiros turn to each other and trade two short lines (for example Programming and Master Control about the next break).
- Why: Kiros relate to each other, not only to the visitor.
- Notes: curated dialogue pairs in code (no Bedrock), same rules as small talk (R15.4). Uses the ambient slot, so at most one chat at a time. A Kiro may face left by mirroring the figure (brand.md allows scaling; confirm mirroring with the owner).
- Rough criteria: an ambient chat SHALL show both lines in order, each for at least 3 s, and SHALL stop at once when either Kiro gets an event.
- Risks: owner confirmation on mirroring the traced body.

## A5 Viewer tastes and an audience meter
- What the visitor sees: each viewer has a taste (likes Kiro news, likes AWS news, likes talks, likes videos). Viewers cheer, stay or wander off depending on what airs. A small "audience meter" (視聴率-style, clearly marked as simulated) feeds Programming Kiro, who then prefers programs the audience liked.
- Why: a feedback loop: the world reacts and learns, like a real station reading ratings.
- Notes: pure `reaction(viewer, item)` and `audienceScore`; `pickProgram` gets an optional weight with unit tests that keep fairness (every program still airs). Simulated numbers only, never presented as real data.
- Rough criteria: WHEN a program airs THEN each viewer SHALL react according to its taste; Programming Kiro's next pick SHALL use the scores without starving any program.
- Risks: changes scheduler behaviour; keep existing scheduler tests green.

## A6 Each Kiro's diary of today
- What the visitor sees: clicking a Kiro shows "Today" with a few lines built from what really happened in this guest's world: CMs aired, programs delivered, news drills, Gateway spikes.
- Why: memory makes characters feel like they live through time.
- Notes: built from the `events` table (already per guest with RLS). Template lines from facts; Bedrock optional for wording only, validated like `/api/cm` (no new facts). Shown in the info panel.
- Rough criteria: the diary SHALL list only events that exist for this guest today, newest first, at most 5 lines.
- Risks: if Bedrock is used, the same validation as CM copy; otherwise none.

## A7 Energy and mood
- What the visitor sees: a Kiro that handled many events gets sleepy eyes and slows down; after a quiet while (or a coffee in the break room, A2) it perks up. Happy after a good report.
- Why: inner state that changes over time.
- Notes: small pure model `energyAfter(events, minutes)`; new eye shape `sleepy` (no sad or hurt looks, per brand.md). Not saved.
- Rough criteria: energy SHALL never block a Kiro from doing its job; low energy SHALL only change eyes and idle speed.
- Risks: none.

## A8 Kiros notice the visitor
- What the visitor sees: eyes follow the mouse pointer a little when it is near; a returning guest is greeted ("Welcome back!") by the nearest idle Kiro; a Kiro that is clicked looks at the visitor.
- Why: the world knows you are there.
- Notes: eye offset is clamped inside the eye whites area; uses the guest visit count (localStorage). Reduced motion: no eye following.
- Rough criteria: WHILE the pointer is within 150 units of a Kiro THEN its eyes SHALL shift toward it by at most 2 units.
- Risks: performance (throttle pointer events).

## A9 Seasons and calendar props
- What the visitor sees: seasonal props on top of persona props, by the Tokyo calendar: scarves in winter, New Year decorations in early January (the contest deadline is 2027-01-16), cherry blossoms in spring.
- Why: the world lives through the year.
- Notes: `seasonalProps(date)` adds to the prop registry; never covers the eyes or changes the body. No religious or political symbols beyond common seasonal decorations; keep it neutral.
- Rough criteria: on a given date the same props SHALL appear for every visitor; props SHALL follow brand.md.
- Risks: cultural sensitivity: keep to generic seasonal items.

## A10 Engineer Kiro ships real releases
- What the visitor sees: when a new version of the app is live, Engineer Kiro "ships" it from the cloud: a small parcel floats down, the Amplify tile glows, and a note says "New version live" with the deploy date.
- Why: ties the world to real AWS Amplify deployments, the heart of the contest.
- Notes: build metadata injected at build time (for example commit id and build time through Vite `define`), compared with the last version the guest saw (localStorage). No AWS API call from the browser.
- Rough criteria: WHEN the app version differs from the last one this browser saw THEN Engineer Kiro SHALL play the ship animation once.
- Risks: none for data; make sure build metadata holds no secrets.

## A11 Milestones and small celebrations
- What the visitor sees: the 10th CM aired, the first drill, the first full day: a short celebration (confetti that falls slowly, no flashing) and a badge in the footer area.
- Why: shared history between the visitor and the Kiros.
- Notes: milestones computed from `events` (A6). Confetti respects reduced motion (static badge only) and the 3-flashes rule.
- Rough criteria: each milestone SHALL celebrate once per guest.
- Risks: none.

## A12 Shareable "station diary" card
- What the visitor (or owner) gets: a one-click image card of today's station life (characters, what aired, a fun line), rendered with the media/ Remotion workspace, ready for X or YouTube community posts.
- Why: the world's life leaves the app and reaches people.
- Notes: reuse the pure figure from R15 in Remotion (`renderStill`), the trademark notice on the card (brand.md). Publishing stays an owner gate; this only makes the file.
- Rough criteria: the card SHALL include the trademark notice and only facts from the guest's events.
- Risks: brand rules on public images; publishing is a gate.
