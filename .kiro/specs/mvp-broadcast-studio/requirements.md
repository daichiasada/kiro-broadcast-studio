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
- The system SHALL show three separate buildings: Ad Agency (CM Creator Kiro), Broadcast Station (existing Kiros plus Program Creator Kiro) and Viewers' Homes (an apartment-style building with three separate homes, each with its own Viewer Kiro and TV). The CM creator and the viewers SHALL NOT share a building.
- All characters SHALL be Kiros. The Kiro states SHALL include `happy` in addition to idle, move, work and alert.
- WHEN an event is triggered THEN related Kiros in any building SHALL react and show a speech bubble. Kiros outside the AI-written set use fixed English lines.
- State of all Kiros, including these, SHALL be persisted per guest (R5).

## R10 CM supply chain: agency makes, station decides
User story: As a visitor, I see how a commercial about the latest AWS and Kiro updates travels from the ad agency to the viewers' TVs, and who decides what airs when.
- A "CM" SHALL be a 15 or 30 second spot announcing the latest AWS and Kiro updates (15 s = one update, 30 s = three, mixing Kiro and AWS). Scene times SHALL add up to exactly the spot length.
- WHEN the visitor asks the ad agency for a CM THEN CM Creator Kiro SHALL gather the news and make the CM, AND the CM SHALL be delivered to the station (a tape visibly travels between the buildings).
- A delivered CM SHALL go into the station's library and MAY air many times. The station SHALL run each CM up to 3 times, then retire it.
- The station, not the visitor, SHALL decide which CM airs and when. Rule: the CM aired the fewest times goes first, oldest delivery on ties, and the CM that just aired is skipped when another is available. A break starts at least 10 s after the decision and 4 s after the previous CM ends, so CMs never overlap. The next break and each CM's count (for example "aired 2/3") SHALL be visible, and the panel SHALL say Programming Kiro decides.
- WHEN a CM finishes airing THEN the station (Programming Kiro) SHALL report back to the ad agency: a report visibly travels from the station to the agency, CM Creator Kiro acknowledges it, and the agency panel SHALL list the report (CM, play number, time). The report for the last play SHALL say the campaign is complete. A busy agency SHALL still record the report without interrupting its work.
- WHILE a CM is on air THEN every home's TV SHALL show it, a player SHALL show the scene, and the sources SHALL be listed as links.
- Delivery and every airing SHALL be saved as events (`add_cm_slot`, `cm_aired` with the play number).
- Update content SHALL come from a curated, human-reviewed list (`shared/updates.json`), rephrased, with source links. The agency's "gathering" is a simulation over that list in the MVP.
- The Bedrock prompt MAY include one update by id from the curated list. Unknown ids SHALL be rejected.

## R11 Roles
User story: As a visitor, I can tell who does what, and which IT layer each role belongs to.
- Inside the Broadcast Station: Programming Kiro (Business: decides what airs and when, reports to the agency), Program Creator Kiro (Business: makes shows, pauses for breaks), Gateway Kiro (Integration: receives files from outside, sends the signal out), Master Control Kiro (Infrastructure & Ops: plays the CM on air), Ops Kiro (Infrastructure & Ops: monitors, scales).
- Engineer Kiro SHALL live in "The Cloud", above and outside every building (layer Platform). Engineer builds and deploys the whole world and is not part of the broadcast chain.
- Each role SHALL own one visible step of the CM flow or of an incident, with a speech bubble.
- Scenes that share a Kiro (a CM on air during an incident) SHALL NOT undo each other's states.
- No content-review ("kosa") step in the MVP.
