---
inclusion: auto
name: broadcast-loudness
description: Broadcast loudness targets (Japan -24 LKFS, EBU -23 LUFS) and how we normalise and record loudness for generated audio. Use when adding or changing any audio (Polly narration, CM sound, Remotion exports).
---

# Loudness

## What it is
Loudness is the average perceived level of a whole program or CM, measured with the ITU-R BS.1770 algorithm and expressed in LKFS (the same unit as LUFS).
Stations align everything to one target so a CM is not louder than the program around it. True peak (the highest level, including peaks between samples) is kept below a ceiling.

## How real stations do it
- Japan: JBA technical standard T032 and ARIB TR-B32 set an average of -24 LKFS for programs and CMs, measured over the whole item, with a true-peak ceiling.
- T032 has a guideline for each stage: production, MA, delivery QC (納品検査) and master control.
- ARIB TR-B32 v1.7 (2026-10) adds advice for content that is also streamed online.
- Measurement: ITU-R BS.1770, now revision -6 (12/2026). -5 (11/2023) is superseded, but tools may still cite it. State the revision you used.
- Europe (comparison): EBU R 128 targets -23 LUFS, max true peak -1 dBTP, plus Loudness Range.
- US (comparison): ATSC A/85 targets -24 LKFS and is binding through the CALM Act rules.
- Delivery QC rejects or returns files that miss the target. CM files exchanged under JBA T035 must follow T032.

| Context | Target | Source |
|---|---|---|
| Japan TV (our default) | -24 LKFS | JBA T032 / ARIB TR-B32 |
| Europe TV | -23 LUFS | EBU R 128 |
| US TV | -24 LKFS | ATSC A/85 |

## How this app models it
- Today CMs (`useCmPipeline`) and programs (`useProduction`) are SVG scenes and text; most have no real audio. Loudness is metadata plus a check.
- When we render audio (Amazon Polly narration, CM sound, Remotion exports for YouTube and X):
  - Normalise with ffmpeg `loudnorm` in two passes: pass 1 measures (`print_format=json`), pass 2 applies the measured values with `I=-24:TP=-2:LRA=7` (`linear=true`).
  - Measure the output again (ffmpeg `ebur128` with `peak=true`) and store the result, not the requested target.
- Metadata on each rendered item: `loudness: { integratedLkfs, truePeakDbtp, lra, target: -24, tool: 'ffmpeg loudnorm <version>', standard: 'ITU-R BS.1770', measuredAt }`.
- Gateway Kiro's delivery check can compare `integratedLkfs` against the target (for example within 1 LU) and flag misses in the report.

## Rules for agents
- Do use -24 LKFS as the default target for anything that plays in the station or is exported.
- Do store measured values with the tool name and version. Never store only the target.
- Do use an existing meter (ffmpeg). Don't write our own loudness algorithm.
- Do measure the whole item, including CMs of 15 s and 30 s, not a short excerpt.
- Don't say "T032 compliant", "ARIB compliant" or "broadcast compliant". Say "normalised to -24 LKFS (simulated broadcast target)".
- Don't mix targets: if a platform (YouTube, X) applies its own normalisation, keep our file at -24 and note it.
- Don't copy text or tables from JBA, ARIB, ITU, EBU or ATSC documents. Summarise and link.
- Do add ffmpeg (or any new tool or paid service such as Polly) only through a task the owner approved.

## Sources
- JBA T032 operation guideline, 2020-06-01 edition (rule T032-2020): https://www.j-ba.or.jp/stance/files/8e35d79311b656d052fde17b0af636c7759f7ff8.pdf . Free, no licence stated.
- ARIB TR-B32: JA v1.7 (2026-10-09, paid for non-members): https://www.arib.or.jp/kikaku/kikaku_hoso/tr-b32.html . EN v1.5-E1 (2016-09-29, free, all rights reserved): https://www.arib.or.jp/english/html/overview/doc/8-TR-B32v1_5-E1.pdf
- ITU-R BS.1770-6 (12/2026): https://www.itu.int/rec/R-REC-BS.1770
- EBU R 128 V5 (2023-11): https://tech.ebu.ch/docs/r/r128.pdf . EBU Tech 3343: https://tech.ebu.ch/docs/tech/tech3343.pdf
- ATSC A/85:2026-07 (approved 2026-07-08): https://www.atsc.org/atsc-documents/a85-techniques-for-establishing-and-maintaining-audio-loudness-for-digital-television/
- ffmpeg loudnorm and ebur128 filters (tool docs, not in the research report): https://ffmpeg.org/ffmpeg-filters.html#loudnorm
- UNVERIFIED: the exact Japanese true-peak ceiling and tolerance; the report does not state them. Our `TP=-2` is the ffmpeg default, not a Japanese rule.
- UNVERIFIED: which BS.1770 revision ffmpeg implements; record the ffmpeg version instead.
- UNVERIFIED: the JBA T032-2020 rule page and reference audio page were not fetched.
- Research basis: `research/broadcast.md` items 8, 10, 19, 20, 21 (read 2026-12-28).
