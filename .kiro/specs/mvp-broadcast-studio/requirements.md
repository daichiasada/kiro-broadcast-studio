# Requirements: MVP

## R1 Station view
User story: As a visitor, I see a cross-section of a broadcast station with 3-4 rooms.
- WHEN the page loads THEN the system SHALL show rooms: Programming & Operations, Integration Gateway, Master & Infrastructure (optional 4th).
- Each room SHALL be labeled with its IT layer.

## R2 Kiro characters
- The system SHALL show every Kiro defined in `KIROS` (10 today), each with a role and a layer. (Changed by the owner on 2026-12-28; it said 3-5.)
- Each Kiro SHALL animate through idle, move, work and alert states.

## R3 Kiro info
- WHEN the user clicks a Kiro THEN the system SHALL show its role and the layer it is responsible for.

## R4 Events
- The system SHALL offer event buttons, e.g. `Add CM Slot`, `Gateway Spike`.
- WHEN an event is triggered THEN related Kiros SHALL react (move/alert/work)
  AND each SHALL show a speech bubble with impact and response generated via Amazon Bedrock.
- IF Bedrock fails or times out THEN the system SHALL show a canned fallback message.

## R5 Persistence
- The system SHALL store Kiro state, event history and logs in PostgreSQL 17.
- RLS SHALL ensure a guest sees only their own data.

## R6 Guest mode
- WHEN a visitor opens the app THEN the system SHALL start a guest session without a password.

## R7 Contest delivery
- UI/output in English; deployed in ap-northeast-1; handles backend wake-up after 7 idle days.

## R8 Submission artifacts
- The repo SHALL include a README, and the app SHALL be reachable at a public URL during judging.
- The team SHALL produce proof of Amplify skill install, a demo video under 3 minutes, and a 500+ word article.

## R9 Three buildings and the TV chain
User story: As a visitor, I see who makes ads, who makes shows and who watches, so I understand how IT changes reach real viewers.
- The system SHALL show separate buildings: Ad Agency (CM Creator Kiro), Production Company (Program Creator Kiro), Broadcast Station (Programming, Gateway, Master Control and Ops Kiros) and Viewers' Homes (an apartment-style building with three separate homes, each with its own Viewer Kiro and TV). The CM creator and the viewers SHALL NOT share a building.
- All characters SHALL be Kiros. The Kiro states SHALL include `happy` in addition to idle, move, work and alert.
- WHEN an event is triggered THEN related Kiros in any building SHALL react and show a speech bubble. Kiros outside the AI-written set use fixed English lines.
- State of all Kiros, including these, SHALL be persisted per guest (R5).

## R10 CM supply chain: agency makes, station decides
User story: As a visitor, I see how a commercial about the latest AWS and Kiro updates travels from the ad agency to the viewers' TVs, and who decides what airs when.
- A "CM" SHALL be a 15 or 30 second spot announcing the latest AWS and Kiro updates (15 s = one update, 30 s = three, mixing Kiro and AWS). Scene times SHALL add up to exactly the spot length.
- The ad agency's agent (CM Creator Kiro) SHALL work on its own, started by a periodic trigger (first run shortly after the station is ready, then at a fixed interval). Each run SHALL gather the latest AWS and Kiro updates, write the script, make BOTH a 15 second and a 30 second version, and deliver both to the station (a tape visibly travels between the buildings). The visitor SHALL NOT need to ask for a CM. The screen SHALL show when the next run starts, and offer one "run the trigger now" button as a demo aid.
- The script SHALL be written dynamically by Amazon Bedrock from the curated updates only (by id, never from free text). The output SHALL be validated (length, no links or markup, every number in the copy must appear in the source text). On any failure, or when Bedrock is not available, the agency SHALL use the curated text and the screen SHALL say so.
- Before making CMs the agency SHALL check the station's stock. If four or more CMs are still waiting, it SHALL skip that run and say so.
- A delivered CM SHALL go into the station's library and MAY air many times. The station SHALL run each CM up to 3 times, then retire it.
- The station, not the visitor, SHALL decide which CM airs and when. A CM airs in a commercial break between programs (R12), never in the middle of a program. Rule: the CM aired the fewest times goes first, oldest delivery on ties, and the CM that just aired is skipped when another is available. One CM airs per break, so CMs never overlap. The next CM to air and each CM's count (for example "aired 2/3") SHALL be visible, and the panel SHALL say Programming Kiro decides.
- WHEN a CM finishes airing THEN the station (Programming Kiro) SHALL report back to the ad agency: a report visibly travels from the station to the agency, CM Creator Kiro acknowledges it, and the agency panel SHALL list the report (CM, play number, time). The report for the last play SHALL say the campaign is complete. A busy agency SHALL still record the report without interrupting its work.
- WHILE a CM is on air THEN every home's TV SHALL show it, a player SHALL show the scene, and the sources SHALL be listed as links.
- Delivery and every airing SHALL be saved as events (`add_cm_slot`, `cm_aired` with the play number).
- Update content SHALL come from a curated, human-reviewed list (`shared/updates.json`), rephrased, with source links. The agency's "gathering" is a simulation over that list in the MVP.
- The Bedrock prompt MAY include one update by id from the curated list. Unknown ids SHALL be rejected.

## R11 Roles
User story: As a visitor, I can tell who does what, and which IT layer each role belongs to.
- Inside the Broadcast Station: Programming Kiro (Business: decides which program and which CM airs and when, reports back to the agency and the production company), Gateway Kiro (Integration: receives CMs and programs from outside, sends the signal out), Master Control Kiro (Infrastructure & Ops: plays programs and CMs on air, and is the one who orders an emergency news flash), Ops Kiro (Infrastructure & Ops: monitors, scales).
- Engineer Kiro SHALL live in "The Cloud", above and outside every building (layer Platform). Engineer builds the world with Kiro and AWS services and is not part of the broadcast chain.
- Each role SHALL own one visible step of the CM flow or of an incident, with a speech bubble.
- Scenes that share a Kiro (a CM on air during an incident) SHALL NOT undo each other's states.
- No content-review ("kosa") step in the MVP.

## R12 TV programs made by a production company
User story: As a visitor, I see that programs are made outside the station, and that the station only decides which program goes on air and when.
- A TV program SHALL be 5 to 15 minutes long and play in real time. The channel SHALL alternate: program, commercial break, program, and so on.
- A Production Company building SHALL hold Program Creator Kiro. Program Creator Kiro SHALL research official AWS and Kiro content, plan the show (video or talk), make it, and deliver it to the station. The station SHALL NOT make programs.
- Production SHALL run on its own, without a button: research, plan, produce, deliver (visible steps and speech bubbles). Delivered programs go into the station's program library. Gateway Kiro receives them (a reel visibly travels from the production company to the station).
- There SHALL be two kinds of program. A video program embeds an official AWS or Kiro video unchanged, with credit and a link. A talk program retells an official AWS or Kiro blog post in our own words, in scenes, with a link to the original. Nothing is copied word for word.
- Sources SHALL be official only: aws.amazon.com, docs.aws.amazon.com, kiro.dev and the official Kiro videos. Personal blogs and community posts SHALL NOT be used, for programs or for CM update items.
- Programming Kiro SHALL decide which program airs and when: fewest airings first, a different kind from the last one when possible, oldest delivery on ties, and never the same program twice in a row when another is available. Programs MAY rerun without limit. The next programs SHALL be shown as a program guide.
- WHILE no program has been delivered yet THEN the screens SHALL show a "PLEASE STAND BY" test pattern, and the channel SHALL start by itself when the first program arrives.
- After a program airs, the station SHALL report back to the production company (envelope), and Program Creator Kiro SHALL acknowledge it.
- The visitor SHALL be able to skip to the next break so a demo does not need to wait. Skipping ends the current program early and goes to the commercial break, or to the next program when no CM is waiting.
- Videos start muted (browsers block sound on autoplay) and the visitor can unmute. If a video cannot play, the channel SHALL carry on with the next block.
- Program deliveries and each program that goes on air SHALL be saved as events (`program_delivered`, `program_aired`).

## R13 Breaking news from AWS Health
User story: As a visitor, I see the station drop everything for an emergency news flash, the way a real station does for an earthquake, driven by AWS Health.
- The server SHALL read the public AWS Health Dashboard current events (no account needed), from one fixed URL, cache the answer for 60 s, limit its size and time, and pass only a cleaned subset to the browser. The AWS Health API (needs Business Support+) is not used.
- An "AWS Health" beacon in the cloud SHALL show the state: checking, all clear, events elsewhere (count), alert in the home Region, or offline.
- WHEN a new open event appears for the home Region (ap-northeast-1, Tokyo), OR the visitor presses "Run a breaking news drill", THEN the emergency SHALL run in this order: (1) Gateway Kiro receives the alert and passes it to Master Control Kiro; (2) Master Control Kiro orders the emergency news flash (about 3 s in which the regular broadcast still runs); (3) on that order the station cancels what is on air at once (program or commercial), shows a red BREAKING NEWS bulletin (about 30 s, three scenes: what happened, what AWS says, what it means for us), and turns every TV to NEWS; Programming Kiro follows the order and does not decide it, Ops Kiro checks the impact.
- AFTER the bulletin THEN Master Control Kiro SHALL announce all clear and hand the channel back, and Programming Kiro SHALL resume by picking the next program as usual. A cancelled program or CM airing SHALL NOT count as aired and SHALL NOT be reported as aired.
- The drill SHALL be clearly marked DRILL and SHALL use a generic example event, never a real service outage.
- Events for other Regions SHALL be listed neutrally (service, Region, since when) and SHALL NOT interrupt the broadcast or be dramatised.
- Feed text SHALL be treated as untrusted: shown as plain text only, never sent to Amazon Bedrock.
- The red alert SHALL NOT flash faster than once per second and SHALL be static when the visitor prefers reduced motion.
- Each news flash SHALL be saved as an event (`news_flash`, with `source` drill or live).

## R14 The Cloud: the AWS services behind this world
User story: As a judge or visitor, I can see which real AWS services this app runs on, what each one does here, and whether it is live.
- The Cloud SHALL show one tile for each service the app really uses: AWS Amplify, PostgreSQL (Amplify backend), Better Auth (Amplify auth), Amazon Bedrock, AWS Health, and Kiro (the build tool). It SHALL NOT list a service the app does not use.
- Clicking a tile (or pressing Enter on it) SHALL show what it does in this app, where the visitor sees it, and a link to the official documentation. Links SHALL go to official hosts only.
- Tiles SHALL show honest state. The Bedrock tile SHALL say whether the last speech bubbles came from Bedrock ("Live replies") or from the fixed fallback lines ("Offline replies"), and "Not used yet" before any. The AWS Health tile SHALL show the feed state and SHALL pulse (once per second at most, static under reduced motion) while a home-Region alert or drill is on.
- Where the app runs locally in Docker instead of AWS, the tile text SHALL say so.

## R15 Kiro personas: a world that feels alive
User story: As a visitor, I can tell each Kiro's job at a glance from what it wears or holds, and the world feels alive even when nothing is happening.
Scope: approved by the owner with the persona planning request. Extends R2 (characters) and R3 (Kiro info). Character art follows `.kiro/steering/brand.md` decision 2 and "Rules for characters". Each criterion ends with how to check it.

Persona data
- R15.1 The system SHALL define a persona for every Kiro in `KIROS`: one or two props, one accent colour, one idle habit and at least three small-talk lines. Check: unit test (`persona.test.ts`) iterates `KIROS`.
- R15.2 Every prop named in a persona SHALL exist in the prop registry, and every registry entry SHALL render a group with `data-prop="<id>"`. Check: unit test.
- R15.3 Each accent colour SHALL be a `#rrggbb` value, unique per Kiro, and used on props only. The body SHALL stay white and the eyes black whatever the accent. Check: unit test on the data and on the rendered markup of every Kiro.
- R15.4 Small-talk lines SHALL be fixed English text in the code: 12 words or fewer, printable ASCII, no digits, no links, no words from the hype list in `edu-writing-style.md`. They SHALL NOT come from Amazon Bedrock or any outside text, and SHALL NOT state facts about AWS or Kiro. Check: unit test; reader test result in the review notes.

Character art
- R15.5 WHEN a Kiro is drawn THEN the system SHALL draw the traced ghost (`GHOST_BODY`, white, dark outline) with `GHOST_EYES` in black and the persona's prop layers placed from `GHOST_ANCHORS`. There SHALL be no mouth and no cheeks. Check: e2e finds every persona prop as `[data-kiro="<slug>"] [data-prop="<id>"]`; screenshot in the review notes.
- R15.6 The eyes SHALL follow the Kiro state: idle and move normal, work focused, happy as arcs, alert wide. The figure SHALL report the shape in `data-eyes` (`normal`, `focused`, `happy`, `wide`, `closed`). Check: unit test of `eyeShape`; e2e: after `Gateway Spike`, Gateway Kiro shows `data-eyes="wide"`.
- R15.7 The existing character behaviour SHALL keep working: `role="button"`, `tabIndex` 0, Enter and Space select, `aria-label` "<name>, <state>", CSS classes `kiro kiro-<state>` and the `.kiro-body` motion wrapper, the selected outline, the focus ring, and the `!`, `★` and `⚙` state badges. Check: existing e2e passes; e2e tabs to a Kiro and opens its panel with Enter.
- R15.8 The character art SHALL be a pure function of its props: no hooks, timers, randomness, clock reads, CSS classes or CSS animation inside the figure. The same props SHALL give the same markup, so the `media/` Remotion workspace can draw it frame by frame. Check: unit test renders the figure twice with `renderToStaticMarkup`, compares the output and finds no `class=` attribute.

Alive behaviour
- R15.9 WHILE motion is allowed THEN each Kiro SHALL blink (eyes closed for about 150 ms) at its own random interval of 2.5 to 6 s, except in the happy state. Check: unit test of the interval bounds; e2e sees `data-eyes="closed"` on some Kiro within 10 s.
- R15.10 WHILE motion is allowed AND a Kiro is idle THEN the Kiro SHALL now and then play its persona habit (about 1.2 s; at most one habit in the whole world at a time; next start 10 to 25 s later). The habit SHALL start and end in the neutral pose, and the figure SHALL show `data-habit="<id>"` while it plays. Check: unit test of `habitPose` (neutral at t=0 and t=1, bounded offsets); e2e sees a `data-habit` within 40 s.
- R15.11 WHEN the ambient timer fires (12 to 25 s, random, after the last ambient bubble ended) THEN the system SHALL pick one idle Kiro that has no other bubble and show one of its small-talk lines for 5 s, marked `data-ambient="true"`. At most one ambient bubble SHALL be on screen. The same Kiro SHALL NOT say the same line twice in a row. Check: unit test of `pickAmbient`; e2e sees one ambient bubble within 40 s and never more than one.
- R15.12 IF a Kiro showing an ambient bubble gets any other bubble THEN the other bubble SHALL replace the ambient one at once. Check: unit test of the bubble merge (`bubbleFor`).
- R15.13 WHILE breaking news runs (from Gateway Kiro receiving the alert until Master Control Kiro's all-clear bubble is gone) THEN the system SHALL show no ambient bubble, SHALL remove one already shown at once, SHALL start no new one, and SHALL start no habit. Check: e2e polls during the whole breaking news drill and finds no `[data-ambient]`.
- R15.14 WHILE the visitor prefers reduced motion THEN the system SHALL NOT blink, play habits or run idle motion, and SHALL still show small-talk bubbles as text. A change of the setting SHALL apply without a reload. Check: e2e with `emulateMedia({ reducedMotion: 'reduce' })`: no `data-eyes="closed"` and no `data-habit` for 40 s, one ambient bubble appears, `.kiro-body` reports `animation-name: none`.
- R15.15 Alive behaviour SHALL stay inside the flash rules of `edu-accessibility.md`: nothing it changes alternates more than once per second, and it adds no red or full-screen effect. Check: unit test of the timing bounds (blink gap >= 2.5 s, habit gap >= 10 s, ambient gap >= 12 s).
- R15.16 Ambient bubbles SHALL NOT be announced by screen readers (no `role="status"`, `aria-live="off"`). Event bubbles keep `role="status"`. Check: e2e reads the attributes.
- R15.17 Alive behaviour SHALL be visual only: it SHALL NOT change saved Kiro state, write events or logs, or call the API. Check: unit test reads the source of `ambient.ts` and `useAlive.ts` and finds no import of `backend`, `useStation` or `guest` and no `fetch(`; `useAlive` takes no `setKiro` argument.

Kiro info and notice
- R15.18 WHEN the visitor selects a Kiro (click, Enter or Space) THEN the info panel SHALL show, in addition to role and layer, one persona line with its props and habit, for example "Wears a headset. Now and then: adjusts the headset." Check: unit test of `personaLine` for every Kiro; e2e opens Master Control Kiro and reads the line.
- R15.19 The app footer SHALL show the trademark notice from `brand.md` word for word. Check: e2e reads the footer text; unit test that `app/src/brand.ts` matches `KIRO_TRADEMARK_NOTICE` in `media/src/brand/KiroLogo.tsx`.

## R16 Kiro Town: one town map
User story: As a visitor, I see one small town where the Kiros live and work, and I open details only when I want them.
Scope: owner intent of 2026-12-29 ("make a map like buildings or one town; the broadcast station has a radio tower"). The criteria below were drafted by the planner. Spec change: needs owner approval (gate "new or changed requirements").
R16 replaces the stacked-box layout of R1 and R9 and the four permanent text cards. It keeps every behaviour of R2-R15. The R1 cross-section now lives in the station cutaway (R16.10). The R10 items "next CM" and "aired 2/3" stay visible, but on demand: the next CM sits in the status strip, the counts in the station sheet.
Evidence for the change (owner screenshots): about 480 words on the page; the four cards outweigh the world; at 390 px wide the map text is about 7 px and the page is 2180 px tall; at 1440 x 900 the homes are below the first screen.

### Owner's answers (PR #14, issue #16)
The owner answered Q1 to Q5 and approved the reading of Q5 below. The questions stay as the record; each ends with its decision.
- Q1 Station sign. Should the station building show the app name? The name "Kiro Broadcast Studio" contains the Kiro mark, and `brand.md` still lists that name as an open question.
  Decision: the station sign reads "Kiro World Station" (approved by the owner). It is plain text, with no logo or ghost (R16.27). The sign uses the Kiro name, so how `brand.md` treats it (trademark notice, name rules) needs the owner's check before 3i.4 draws the sign; until then the sign text lives in one constant, `STATION_SIGN`.
- Q2 Ring motion and WCAG 2.2.2. Continuous rings are automatic motion that lasts more than 5 s. On 2026-12-28 the owner dropped a pause control (task 3h.6). Decision: recommended default (rings stop after at most 5 s). The rings move for one burst of at most 5 s when the signal turns on or the news starts, then stay as static rings. This meets 2.2.2 without a pause control. The alternative is continuous slow rings that stop only under reduced motion; that is a known 2.2.2 gap.
- Q3 Cutaways for the Ad Agency and the Production Company. Decision: the Ad Agency and the Production Company get the same cutaway as the station. They use the same zoom as the station and cost little. The houses get no cutaway, because each window already shows the Viewer Kiro and the TV.
- Q4 Phone layout. Decision: recommended default (780 px minimum, sideways pan). The town keeps a fixed minimum width (780 CSS px) inside a horizontal pan area, and zooming uses the browser's own pinch zoom. Custom pinch-zoom code or a gesture library is the alternative; a library needs the owner's OK (new dependency).
- Q5 Where the TV player lives. The owner allows the "On air" display to appear as a sign above the TV station, and approved this reading: the sign only displays the on-air state in words. The YouTube player stays on the page, mounted at all times, in the On-air dock. On desktop the dock sits beside the town on the first screen. On a phone it sits under the town, and a "Watch" button in the status strip scrolls to it. The alternative is a player that opens only on tap. That alternative breaks R12, because unmounting the YouTube iframe stops the video and its "ended" message.

### Town map
- R16.1 WHEN the station is ready THEN the system SHALL draw one town panorama in one SVG (`svg[data-town]`, `role="img"`, accessible name starting with "Kiro Town"). The Broadcast Station SHALL carry a sign (`[data-station-sign]`) with the text "Kiro World Station" (Q1). The panorama SHALL contain a sky band with the six service tiles (R14) and Engineer Kiro on a cloud; a town with at least two streets (`[data-street]`), trees and lamp posts; the Ad Agency and the Production Company as separate buildings on their own blocks; the Broadcast Station as the widest building, in the middle third of the map; and a residential area with three houses (`[data-house="home1"]` to `home3`). Check: e2e finds every element and reads the sign text; unit test of `town/layout.ts`: building rectangles do not overlap, all lie inside the view box, the station is the widest and its center is in the middle third.
- R16.2 The Broadcast Station SHALL have a radio tower on its roof (`[data-tower]`). Each house SHALL show a window, a TV glow and a roof antenna (`[data-antenna="home1"]` to `home3`). The TV in each window SHALL keep today's state text (SHOW, CM, STANDBY, NEWS). Check: e2e finds the tower and three antennas, and reads NEWS in each house during the drill.
- R16.3 The tower SHALL report the signal in `data-signal`: `on` WHILE a program or a CM break is on air, `news` WHILE the breaking news bulletin runs, `off` WHILE the channel shows stand-by (before the first program and while resuming). WHEN the signal is `on` or `news` THEN rings (`[data-ring]`) SHALL be drawn from the tower toward the three antennas. WHEN it is `off` THEN no ring SHALL be drawn. The tower's `aria-label` SHALL name the state in words ("Radio tower, on air", "Radio tower, breaking news", "Radio tower, off air"). Check: unit test of `signalOf` for every block type; e2e reads `off` before the first program, `on` after it starts, `news` during the drill and `on` again after the hand-back.
- R16.4 WHEN the breaking news bulletin starts THEN the rings SHALL flicker exactly once: off and on again, over at least 1 s. They SHALL NOT flicker at any other time. The flicker SHALL be reported as `data-flicker="true"` while it runs. Check: unit test that `FLICKER_MS >= 1000`; e2e sees `data-flicker="true"` at the start of the drill and no `data-flicker` 2 s later.
- R16.5 WHEN the signal turns `on` or `news` THEN the rings SHALL move outward slowly (one ring cycle of 2 s or more) for at most 5 s in total, then stay still (default of Q2). WHILE the visitor prefers reduced motion THEN the rings SHALL be static and SHALL NOT flicker; `data-signal` and the tower label still change. Check: unit test of the timing constants (`RING_CYCLE_MS >= 2000`, `RING_BURST_MS <= 5000`); e2e under `emulateMedia({ reducedMotion: 'reduce' })` reads `animation-name: none` on every `[data-ring]`.
- R16.6 Every colour used by the town art SHALL come from one module, `src/town/palette.ts`, so that day and night (backlog A1) can be added later. Day and night SHALL NOT be built now. Check: unit test reads the source of every file in `src/town/` and `components/Town*.tsx` and finds no `#rgb` or `#rrggbb` literal outside `palette.ts`. Kiro figure files keep their fixed colours (R15.3) and are not checked.

### Kiros in the town
- R16.7 The town SHALL draw every Kiro in `KIROS` exactly once: Kiros of the station, the agency and the production company at a window of their floor or room, the Viewer Kiros in their houses, Engineer Kiro on the cloud. Check: e2e counts `[data-kiro]` equal to the number of Kiros, each slug once, and each Kiro's box inside the box of its building or house, with the cutaway closed and open.
- R16.8 All existing hooks SHALL keep working: `aria-label` "<name>, <state>", `data-kiro`, `data-prop`, `data-eyes`, `data-habit`, `.kiro-body`, `.kiro-pos`, `.svc-tile`, `.bubble` with `role="status"`, ambient bubbles with `data-ambient` (R15.11, R15.16), the CM shelf tapes, the program shelf reels, the travelling tape and reel, and both envelopes. Check: every existing unit and e2e test passes; only selectors that an R16 criterion changes are edited (the town image name, and the station log, which moves into the station sheet).
- R16.9 WHEN a Kiro visits another room (for example Ops goes to the Gateway floor) THEN it SHALL move inside the station to a window of that floor. Tapes and reels SHALL travel along a street from their building's door to the station door, and envelopes SHALL travel back along the same street. Delivery and report times SHALL stay `DELIVER_MS`, `DELIVER_PROGRAM_MS`, `REPORT_MS` and `REPORT_PROGRAM_MS`. WHILE the visitor prefers reduced motion THEN Kiros, tapes, reels and envelopes SHALL jump without a transition. Check: unit test that each delivery path starts at a door, ends at the station door and lies on a `STREETS` segment; e2e under reduced motion reads `transition-duration: 0s` on `.kiro-pos`.

### Cutaway
- R16.10 The Ad Agency, the Production Company and the Broadcast Station SHALL be buttons (`[data-building="<id>"]`, `role="button"`, `tabIndex` 0, `aria-label` "<building name>, open the inside view", `aria-expanded`). WHEN the visitor clicks one, or presses Enter or Space on it, THEN the map SHALL zoom to that building and show its cutaway (`[data-cutaway="<id>"]`) with each floor or room, its name and IT layer, its Kiros and its shelves. The station cutaway SHALL show the three floors Programming & Operations, Integration Gateway and Master & Infrastructure. Check: e2e focuses the station with Tab, presses Enter, reads `aria-expanded="true"` and the three floor names with "Layer:".
- R16.11 WHILE a cutaway is open THEN a "Back to town" button SHALL be visible. WHEN the visitor presses it or Esc, or moves keyboard focus to an element outside that building, THEN the cutaway SHALL close, and after the button or Esc, focus SHALL return to the building. The zoom SHALL take 400 ms or less, and be instant under reduced motion. Check: e2e opens and closes with the button and with Esc, and checks focus; e2e tabs past the last station Kiro and reads `aria-expanded="false"`; e2e under reduced motion reads `transition-duration: 0s` on `[data-camera]`.
- R16.12 Opening or closing a cutaway SHALL NOT create, remove or copy any Kiro, bubble, tape, reel or envelope element. Check: e2e stores the element handle of `[data-kiro="ops"]` before opening and confirms the same node after closing (`isSameNode`).
- R16.13 WHILE breaking news runs THEN the emergency frame (`.emergency-frame`) and the "Breaking news" region SHALL be visible whether or not a cutaway is open. Check: e2e starts the drill with the station cutaway open.

### Information on demand
- R16.14 A status strip (`[data-status-strip]`) SHALL show three one-line items: "On air: …" (program title, "CM break", "Stand by" or "Breaking news"), "Next break: …" (CM title or "no CM waiting"), and "Agency: … · Production: …" (one short phrase each). Each line SHALL be 60 characters or fewer. Check: unit test of `statusLines` for every block type and job phase, including the length limit; e2e sees the strip at 1440 x 900 and at 390 x 844.
- R16.15 The four permanent text cards SHALL be removed. WHEN the visitor selects a Kiro, a service tile or a building THEN an info sheet (`[data-sheet]`, a labelled region with a heading) SHALL open with that item's content. For a Kiro: name, role, layer, blurb and persona line (R15.18). For a tile: today's service card (R14). For the agency: agent status, next run countdown, the "run the trigger now" button and the reports (R10). For the production company: status and reports (R12). For the station: now, next break, the program guide, the program library, the CM library with "aired n/3" and "Programming Kiro decides", and the station log. Check: e2e opens the sheet for Master Control Kiro and reads its persona line; opens the station sheet and reads "Program guide" and "Station log"; opens the Amazon Bedrock tile and finds "Official documentation".
- R16.16 WHEN the viewport is 1024 px wide or more THEN the sheet SHALL slide in over the right edge of the town without changing the map size. WHEN it is narrower THEN the sheet SHALL be a bottom sheet of at most 70% of the viewport height. WHEN the sheet opens THEN focus SHALL move to its heading. WHEN the visitor presses Esc or the close button THEN the sheet SHALL close and focus SHALL return to what opened it. A focused element SHALL NOT be fully hidden by the sheet or the strip (WCAG 2.4.11). Check: e2e at both sizes; e2e tabs with the sheet open and checks that the focused element's box is not fully covered.
- R16.17 The On-air player (`OnAir`: video iframe, talk scenes, "Skip to the next" button, the "Breaking news" region) SHALL stay mounted at all times in an On-air dock (`[data-onair]`, Q5), and SHALL be reachable in one tap or keypress: from the "Watch" button in the status strip and from the "On air" sign above the TV station, which shows the on-air state in words ("On air: …", "Stand by", "Breaking news"). The sign is display only: it does not host, move or replace the player, and the YouTube iframe is never unmounted. Check: e2e at 390 x 844 taps "Watch" and sees the "Skip to the next" button in the viewport; e2e reads the sign text in each state and confirms that the iframe node is the same before and after opening and closing a sheet and a cutaway.
- R16.18 WHEN the page shows 1440 x 900 with no sheet open THEN the visible text in the first screen SHALL be 150 words or fewer, not counting speech bubbles and the On-air dock. Check: e2e walks the text nodes whose boxes intersect the viewport and counts words.
- R16.19 The demo controls SHALL stay buttons with today's names (`Add CM Slot`, `Gateway Spike`, `Run a breaking news drill`, the run-the-trigger-now button) in one row under the status strip. Check: existing e2e.

### Screen sizes
- R16.20 WHEN the viewport is 1440 x 900 THEN the whole town (sky to houses), the status strip and the On-air dock SHALL fit the first screen without scrolling. Check: e2e reads the boxes of `svg[data-town]`, the three houses, the strip and the dock inside the viewport.
- R16.21 WHEN the viewport is 390 x 844 THEN the page SHALL NOT scroll sideways (`document.documentElement.scrollWidth <= 390`). The town SHALL sit in a pan area (`[data-town-pan]`, scrollable sideways, `tabIndex` 0, `aria-label`) that starts centered on the station. The status strip SHALL stay visible while the page scrolls. Check: e2e reads `scrollWidth`, the pan area's `scrollLeft` and the strip's box after scrolling down 600 px.
- R16.22 Text on the map, including speech bubbles, SHALL render at 11 CSS px or more at 390 x 844 and at 1440 x 900. Check: e2e computes, for every `svg[data-town] text`, font size times the screen scale (`getScreenCTM().a`), and reads the computed font size of `.bubble` times the same scale.
- R16.23 Every Kiro, service tile and building button SHALL have a target of at least 24 x 24 CSS px at both sizes (WCAG 2.5.8). Check: e2e reads the bounding boxes.

### Accessibility and brand
- R16.24 Tab SHALL reach every service tile, building and Kiro in reading order: the sky first, then the blocks from left to right. Each SHALL show a visible focus ring with 3:1 contrast and work with Enter and Space. Check: e2e tabs through and collects at least 6 tiles, 3 buildings and every Kiro; palette unit test checks the focus ring contrast.
- R16.25 Decorative town parts (streets, trees, lamp posts, rings, windows) SHALL have `aria-hidden="true"`. State SHALL never be shown by colour alone: the signal also shows in the tower label and on the "On air" sign above the TV station, and the TV state shows as text (WCAG 1.4.1). Check: e2e reads the labels; e2e checks that every `svg[role="img"]` has a non-empty accessible name.
- R16.26 Nothing in the town SHALL flash more than once per second, and the town SHALL add no red or full-screen effect. The emergency frame stays as in R13. Check: unit test of the timing constants; frame-by-frame count of the drill start recorded in the review notes.
- R16.27 Kiro characters SHALL keep `KiroFigure` unchanged (R15.5, R15.8), only scaled. The town SHALL NOT show the Kiro logo, the AWS logo or AWS service icons; the service tiles stay text. The footer SHALL keep the trademark notice (R15.19). Check: unit test that town files do not import from `media/` or reference a logo file; e2e reads the footer notice; screenshot review.
- R16.28 Text on the map SHALL have 4.5:1 contrast against its background, and outlines, focus rings and the TV state text 3:1 (WCAG 1.4.3, 1.4.11). Check: unit test runs `contrastRatio` on every text and background pair declared in `palette.ts`.

### Performance
- R16.29 The town SHALL be plain SVG and CSS with no new runtime or dev dependency. The production JavaScript SHALL grow by 15 kB gzip or less against the baseline recorded before task 3i.4. Check: `git diff` shows no change to the dependency lists in `app/package.json`; the Vite build output before and after is recorded in the review notes.
- R16.30 The town SHALL add no per-frame JavaScript: ring, flicker, zoom and travel motion are CSS transitions or animations. Check: unit test reads the town sources and finds no `requestAnimationFrame` and no `setInterval`.

## R17 Run sheet (運行表)
**Spec change: needs owner approval.** Added for GitHub issue #7. Nothing here is built until the owner approves it and answers the open questions in `.kiro/specs/backlog/run-sheet-questions.md`. Each default below is a proposal, not a decision.

The run sheet is the station's plan for one day. It follows `broadcast-programming-asrun.md`: the plan says what should air, events say what did air, and the two never overwrite each other. In real stations a 運行表 is a second-by-second playlist; ours is a coarse, simulated one with one row per slot.

### Content
- R17.1 The run sheet SHALL cover one Tokyo-time day (00:00 to 24:00 JST, `Asia/Tokyo`) and SHALL contain one row per slot, in time order. Each row SHALL have a start time (JST), a kind (`program`, `break` or `standby`) and these fields: a program row has the program id, title and length; a break row has the CM id, title, length and its offset in milliseconds from the start of the program it belongs to (R10, R12); a stand-by row has the reason (`no program delivered yet` or `resuming`). Check: unit test of `buildRunSheet` for a library with programs and CMs, a library with no program, and a library with no CM; offsets are integers in ms.
- R17.2 The run sheet SHALL show the news-flash rule as one fixed line, not as a timed row: "A news flash pre-empts any CM break or program, then the station hands back to the schedule (R13)." The run sheet SHALL NOT predict when a news flash happens. Check: unit test that `buildRunSheet` output has no row of kind `news`; e2e reads the rule text.
- R17.3 Rows SHALL use the same pure choice rules as the live channel: programs from `planNext` (`programScheduler.ts`) and CMs from `pickNext` (`cmScheduler.ts`, `MAX_PLAYS`). The sheet SHALL NOT add or change selection rules. Check: unit test builds a sheet and compares its program and CM order with a direct run of `planNext` and `pickNext` on the same library; `programScheduler.test.ts` and `cmScheduler.test.ts` stay unchanged and green.

### Author and timing
- R17.4 Programming Kiro SHALL be the author of the run sheet, and it SHALL be built by the deterministic function `buildRunSheet`. It SHALL NOT call Amazon Bedrock or any model. Check: unit test reads `runSheet.ts` and finds no import of `backend`, `fetch` or a model client; `buildRunSheet` returns the same output for the same input.
- R17.5 WHEN the Tokyo clock passes the daily build time (proposed default: 06:00 JST) and no sheet exists for that day, THEN the system SHALL build the sheet for that day with version 1. WHEN a visitor opens the app after that time and no sheet exists for today, THEN the system SHALL build it on load. Check: unit test of the due-time function with fake clocks around 06:00 JST and around midnight JST; e2e opens the app as a new guest and sees version 1.
- R17.6 WHEN a program is delivered (event `program_delivered`) or a CM slot is added (event `add_cm_slot`) THEN the system SHALL build a new version of today's sheet (version + 1) from the library at that moment. The slots that have already passed SHALL be copied unchanged. Check: unit test builds v1, adds a CM, rebuilds, and sees version 2 with the same past slots and a changed future; e2e adds a CM slot and reads "Version 2".
- R17.7 The inputs from the ad agency and the production company SHALL come only from events that already exist (`add_cm_slot`, `program_delivered`). The run sheet SHALL NOT add a new event type, a new report or a new agent. Check: `git diff` of the implementing PR shows no change to the `events.type` check and no new event type in `shared/events.json`.

### Storage
- R17.8 The system SHALL store each version as one row in a new table `run_sheets(id, owner_id, day date, version int, slots jsonb, created_at)` with `unique (owner_id, day, version)`, `owner_id` defaulting to `auth.uid()`, RLS enabled and select and insert policies on `(select auth.uid()) = owner_id`. A forward-only migration SHALL add it (skill add-migration). Rows SHALL NOT be updated: a rebuild inserts a new version. Check: `npm run migrations:check`; `scripts/rls-check.mjs` extended so that guest A reads 1 row, guest B 0 and anon 0; unit test of the slots JSON shape.
- R17.9 Sheets of the guest SHALL be deleted with the guest (`on delete cascade`, R6). Check: the migration text contains `references auth."user"(id) on delete cascade`.

### Screen
- R17.10 The station info sheet (R16.15) SHALL contain a "Run sheet" section and a button "Open the run sheet" (`[data-run-sheet-open]`) that opens a run sheet view (`[data-run-sheet]`), a labelled region with a heading "Run sheet (simulated)", reachable by Tab, Enter and Space, and by touch on a 390 x 844 screen. Check: e2e at 1440 x 900 and 390 x 844 opens it from the station sheet with the keyboard and reads the heading.
- R17.11 The view SHALL be a table (`<table>` with `<th scope>`), showing the day, the version, the time of the build, and one row per slot with time, kind, title, length and offset. It SHALL show the news-flash rule (R17.2). It SHALL follow `edu-accessibility.md`: state is never shown by colour alone, a focused element is not fully hidden by the sheet or strip (WCAG 2.4.11), targets are 24 x 24 CSS px or more, and the page does not scroll sideways at 390 px. Check: e2e reads the table roles, the targets' boxes and `scrollWidth <= 390`; unit test of palette contrast for any new colour (4.5:1 text, 3:1 outlines).
- R17.12 The run sheet SHALL be visible to the owner and to every guest, and each person SHALL see only their own sheets (R6, RLS). Proposed default: guests see it, because every visitor is a guest. Check: rls-check as in R17.8; e2e as a fresh guest opens the view.
- R17.13 The view SHALL carry the words "Run sheet (simulated)" and "Fictional station". It SHALL NOT be called a playlist, a 放送確認書 or proof of broadcast, and SHALL NOT offer download or export. Check: unit test over the view's text constants; e2e reads the heading.

### Live follow and discrepancies
- R17.14 WHILE the channel plays THEN the row that matches the current block of `useChannel` (`program`, `break`, `standby`) SHALL carry `aria-current="true"` and a visible text marker "On air", and the view SHALL scroll it into view only when the visitor has not moved focus inside the table. Check: unit test of `currentSlot(sheet, block, now)` for each block type; e2e starts a program and reads the marker.
- R17.15 The system SHALL compute discrepancies with the pure function `diffAgainstAsRun(sheet, events)`, comparing the plan with the as-run events `cm_aired`, `program_aired` and `news_flash` of the same day. It SHALL report: `pre-empted` (a news flash fell inside a planned break or program), `late` (a program aired later than its planned start by more than 60 s, or was delivered after its slot), `skipped` (a planned spot has no `cm_aired` and its slot has passed) and `unplanned` (an airing that has no row). Check: unit tests with one fixture for each kind and one with no discrepancy.
- R17.16 Discrepancies SHALL be shown next to the row, as text ("Pre-empted by a news flash", "Late by 2 min", "Skipped", "Not on the plan"), with the as-run time. The plan rows SHALL NOT change, and `diffAgainstAsRun` SHALL NOT write to the database. A pre-empted spot SHALL NOT count as aired. Check: unit test that the sheet object is deeply equal before and after `diffAgainstAsRun`; unit test that a pre-empted spot is absent from the aired count; e2e runs the breaking news drill during a break and reads "Pre-empted by a news flash".
- R17.17 The run sheet SHALL stay display only for the channel: it SHALL NOT start, skip, reorder or cancel anything on air, and `useChannel` SHALL NOT read the sheet to decide what plays. Check: unit test reads `useChannel.ts` and finds no import of `runSheet`.

### Cost and performance
- R17.18 The run sheet SHALL add no runtime or dev dependency and no per-frame JavaScript, and SHALL cost no model call. One build SHALL write one row. Check: `git diff` shows no change to the dependency lists in `app/package.json`; unit test reads `runSheet.ts`, `useRunSheet.ts` and the view and finds no `requestAnimationFrame`.

### Open questions for the owner (オーナーへの質問)
Proposed defaults are in each requirement above. The full list, in Japanese and English, is in `.kiro/specs/backlog/run-sheet-questions.md`: build time of day (R17.5), guests (R17.12), history of rebuilds (R17.6, R17.8), separate views for the agency and the production company, and what "late" means (R17.15).
