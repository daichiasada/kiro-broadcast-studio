# Requirements: MVP

## R1 Station view
User story: As a visitor, I see a cross-section of a broadcast station with 3-4 rooms.
- WHEN the page loads THEN the system SHALL show rooms: Programming & Operations, Integration Gateway, Master & Infrastructure (optional 4th).
- Each room SHALL be labeled with its IT layer.

## R2 Kiro characters
- The system SHALL show 3-5 Kiro characters, each with a role and layer.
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
