---
inclusion: auto
name: broadcast-cm-delivery
description: Japanese TV CM delivery rules (CM code, leader, silence, file naming, metadata). Use when changing how CMs are made, delivered, named or reported.
---

# CM delivery (素材搬入)

## What it is
In Japan, a finished CM reaches a station under a joint delivery standard from 民放連 (JBA) and 日本広告業協会 (JAAA).
The standard defines the CM's identity (the 10-digit CM code), the picture and sound around it, the file name and the metadata.
These are real Japanese industry rules. Our app only simulates them; it delivers no real CM to any real station.

## How real stations do it
- Every CM version has a 10-digit CM code: 4 characters for the advertiser (issued by a central registry) plus 6 for the material (chosen by the advertiser), written `AAAA=MMMMMM`.
- Letters I and O, hyphens and spaces are not used in the code. One version, one code. A code is never reused.
- Any change (length, audio mode, captions, even a small picture edit) makes a new version with a new code.
- The code follows the CM from production through spot allocation (素材割付), delivery, playout and the proof of broadcast (放送確認書). No code, no airing.
- Before the CM sits a leader: a few seconds of colour bars with a reference tone, a short credit card (advertiser, title, code, duration, audio mode, captions yes/no), then a hold on the first frame.
- The CM itself starts and ends with at least 0.5 s of silence. A short hold on the last frame follows it.
- File delivery names the file after the code (`CM_<code>.<ext>`), with an XML metadata file of the same name.
- Standard lengths are 15 s and 30 s. Each station decides which media and formats it accepts.
- File-based exchange (JBA T035) also asks for loudness per T032 and no caption text in the first and last second (see `broadcast-loudness.md`, `broadcast-captions.md`).

## How this app models it
- Ad agency Kiro = `useCmPipeline`: periodic trigger, script from `/api/cm`, the CM library, breaks and reports.
- CM lengths are `SpotSeconds` (15 or 30) in `cmSpot.ts`. An `add_cm_slot` event records a new order with `versions: [15, 30]`.
- `cmScheduler.ts` (`pickNext`, `MAX_PLAYS`) is the station's choice of which delivered CM airs next.
- Gateway Kiro receives the delivery. Master Control airs it and writes `cm_aired` (seconds, update ids, play number).
- Metadata we would model on a CM object (our own JSON, shaped after the JBA field list, not the XSD itself):
  - `cmCode` (fictional, e.g. `ZKBS=000101`), `advertiserCode`, `materialCode`
  - `title` (max 30 characters), `sponsor`, `seconds` (15 | 30)
  - `audioMode`, `hasCaptions`, `aspect`, `startTimecode`
  - `headSilenceMs`, `tailSilenceMs` (both >= 500), `leader` (bars, credit, hold: true/false)
  - `loudness` (see loudness file), `deliveredAt`, `copy` ('bedrock' | 'fixed')
- File naming for future exports (Remotion, YouTube, X): `CM_<cmCode with = replaced by _>.mp4` plus a `.json` sidecar.

## Rules for agents
- Do use clearly fictional codes. Reserve the advertiser prefix `ZKBS` and say "fictional" in the UI or docs where codes appear.
- Don't use a real advertiser prefix, a real brand, or the `KIRO` prefix (it contains I and O, which the real format excludes).
- Do issue a new code for every new version (length, audio, captions or picture change). Never reuse a code.
- Do keep 15 s and 30 s as the only CM lengths unless a requirement changes it.
- Do record head and tail silence and leader flags as metadata, even when the CM is SVG scenes with no real audio.
- Do put the CM code in every report and event about a CM once codes exist.
- Don't copy text, tables or the XSD from the JBA standard into the repo. Summarise and link.
- Don't claim a CM meets the real 搬入基準. Say "modelled on" it.
- CM content review (考査) is out of scope.
- VAST/VMAP (IAB) is for online ad serving, not linear traffic. Ignore it unless OTT ad insertion becomes a requirement.

## Sources
- JBA / JAAA, テレビＣＭ素材搬入基準, 2023年2月改訂版, in force from 2023-04-01: https://j-ba.or.jp/stance/jba100805.html (PDF: https://j-ba.or.jp/stance/files/c17dda62354e6a408505bf52da78144453705957.pdf). Free, no licence stated; all rights reserved.
- JBA CM metadata schema TVCMMeta v1.0.0 (2010-09): https://j-ba.or.jp/stance/files/TVCMMeta_v100.zip . Sample: https://j-ba.or.jp/stance/files/CM_YYYY09D15A.zip . Link only; do not ship.
- JBA T035-2026 オンラインによるテレビ番組交換 (revised 2026-05-20), chapter 8 on CM files: https://www.j-ba.or.jp/stance/files/25c47fb0d1994bc95c052f15b4fe734ccbc85af9.pdf
- JBA T034-2022 program exchange metadata: https://www.j-ba.or.jp/stance/files/6962b9bc80b6f7248fced09f248f602b13faa1ac.pdf
- Ad-ID (US equivalent of the CM code, for comparison), support article 2025-01: https://support.ad-id.org/support/solutions/articles/43000540378-components-of-an-ad-id-code
- IAB Tech Lab VAST 4.4 (2026-07-17): https://iabtechlab.com/standards/vast/ . Licence wording conflicts between sources (CC BY 3.0 vs CC BY-NC-ND).
- UNVERIFIED: whether `ZKBS` is unassigned in the real advertiser-code registry was not checked. Keep the "fictional" label regardless.
- Research basis: `research/broadcast.md` items 7, 9, 26, 29 (read 2026-12-28).
