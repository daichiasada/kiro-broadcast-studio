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

## R10 CM = latest AWS and Kiro updates
User story: As a visitor, I learn what is new in AWS and Kiro by watching a short commercial, the way a real TV viewer would.
- A "CM" in this app SHALL be a spot that announces the latest AWS and Kiro updates.
- The system SHALL offer a 15 second spot (one update) and a 30 second spot (three updates, mixing Kiro and AWS). Scene times SHALL add up to exactly the spot length.
- WHILE a spot is on air THEN the TV in every home SHALL show it, a player SHALL show the current scene, and the sources SHALL be listed as links.
- Update content SHALL come from a curated list reviewed by a human (`shared/updates.json`), not fetched live, and SHALL be rephrased, not copied.
- The Bedrock prompt MAY include one update, but only by id from the curated list. Unknown ids SHALL be rejected.
