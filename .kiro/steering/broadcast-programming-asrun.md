---
inclusion: auto
name: broadcast-programming-asrun
description: Programming, traffic, playlist, as-run log and proof of broadcast (放送確認書), mapped to SMPTE BXF and MediaTailor channel assembly. Use when changing scheduling, CM break placement, playout order, or the reports sent after airing.
---

# Programming, traffic and as-run

## What it is
A station plans what airs (programming, 編成), places ordered CMs into breaks (traffic, 運行), plays the result (master control), records what really aired (as-run), and confirms it to the advertiser (放送確認書, proof of broadcast or affidavit).
Internationally, systems exchange these steps as SMPTE BXF messages. AWS MediaTailor channel assembly uses a similar model for OTT channels.

## How real stations do it
- Schedule: programs in time slots, with CM breaks (avails, CM枠) inside or between them. Time CMs belong to a program's sponsors; spot CMs fill station breaks.
- Traffic: matches orders to breaks and allocates material by CM code (素材割付). Output is a playlist.
- Playlist (運行表): a second-by-second running order that playout automation runs frame-accurately.
- As-run log: automation records each event as aired, with actual start time and duration, or as a discrepancy (missed, cut short, pre-empted, late).
- Reconciliation: traffic compares planned against aired, mainly for billable spots. Failed spots get a replacement or make-good (差し替え).
- Proof of broadcast: the station tells the advertiser, per CM code, that each CM aired as ordered. Japanese industry is moving it to a cloud service from April 2027 (seen in search only).
- Breaking news can pre-empt CMs. Pre-empted spots appear as discrepancies, not as aired.

## How this app models it
| Real step | BXF idea | MediaTailor term | Our code |
|---|---|---|---|
| Programming | schedule | channel, program | Programming Kiro, `programScheduler.ts` |
| Program delivery | content | VOD source | `useProduction`, event `program_delivered` |
| CM order | traffic order | ad break | `useCmPipeline`, event `add_cm_slot` |
| Spot placement | schedule event | ad break offset (ms) | `cmScheduler.ts` (`pickNext`) |
| Playlist / playout | playlist | channel playback | `useChannel` (program, break, stand-by) |
| Filler while waiting | – | slate | `useChannel` stand-by block |
| As-run entry | As Run | – | events `program_aired`, `cm_aired` |
| Pre-emption | discrepancy | – | event `news_flash` during a break |
| Proof of broadcast | reconciled As Run | – | report to the ad agency |
| Program report | As Run | – | report to the production company |

- A break is placed at an offset inside or after a program. Keep offsets in milliseconds so a future MediaTailor implementation is a small step.
- Reports to the ad agency and production company are built from as-run events, never from the plan.

## Rules for agents
- Do keep plan and as-run separate. The plan says what should air; events say what did air.
- Do write one as-run event per airing (`cm_aired`, `program_aired`) with seconds and play number. Add actual start time and the CM code when those fields exist.
- Do model a discrepancy when an airing is cut or skipped (for example a news flash). Don't count it as aired in a report.
- Do call the agency report "Proof of broadcast (simulated)". Don't call it a real 放送確認書 or affidavit.
- Do add new event types with a forward-only migration that extends the `events.type` check (see `migrations/`, skill add-migration).
- Don't implement full BXF or copy its schema. Borrow concepts and names in our own words.
- Don't change program or CM selection rules without updating `programScheduler.test.ts` or `cmScheduler.test.ts` first.
- Content review (考査) is out of scope.

## Sources
- SMPTE ST 2021-1:2017 BXF requirements: https://pub.smpte.org/latest/st2021-1/ . ST 2021-4:2023 schema: https://pub.smpte.org/latest/st2021-4/ . Free since 2026-06-17, all rights reserved.
- SMPTE EG 2021-3:2022 BXF use cases (As Run example): https://pub.smpte.org/latest/eg2021-3/eg2021-3-2022.pdf
- SMPTE free-access announcement (2026-06-17): https://www.smpte.org/blog/smpte-makes-its-standards-freely-accessible-openingstandards-library-to-the-global-media-technology-community
- AWS MediaTailor channel assembly (living docs, read 2026-12-28): https://docs.aws.amazon.com/mediatailor/latest/ug/channel-assembly.html , programs and ad breaks: https://docs.aws.amazon.com/mediatailor/latest/ug/channel-assembly-programs.html
- AWS MediaLive schedule (vocabulary only): https://docs.aws.amazon.com/medialive/latest/ug/working-with-schedule.html
- JBA / JAAA CM delivery standard (CM code used on the 放送確認書), 2023-02: https://j-ba.or.jp/stance/jba100805.html
- UNVERIFIED: JAAA 放送確認書 guideline, https://www.jaaa.ne.jp/guideline/tvcm_checklist/ (site under maintenance until 2027-01-05; notice of 2026-07-02 seen in search only). Re-check after that date.
- UNVERIFIED: move to cloud 放送確認書 from April 2027 by 広告EDIセンター (search results only).
- Research basis: `research/broadcast.md` items 4, 15, 17 (read 2026-12-28).
