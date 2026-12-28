---
inclusion: auto
name: broadcast-captions
description: Caption formats and rules (WebVTT in the viewer and for exports, broadcast-side IMSC/TTML and ARIB STD-B36/B37, CM caption timing, WCAG basics). Use when adding or changing captions, subtitles or on-screen speech text for programs, CMs, news flashes or exported videos.
---

# Captions

## What it is
Closed captions (字幕放送) are optional on-screen text of speech and important sounds for viewers who need them.
Browsers play WebVTT through the HTML `<track>` element. Broadcast and professional delivery use TTML profiles (IMSC) and, in Japan, ARIB caption formats.

## How real stations do it
- Japan: captions travel with the programme file, either as data inside the MXF file (ARIB STD-B37) or as a separate caption file (ARIB STD-B36). Exchange rules are in JBA T031 / T035.
- Worldwide delivery: W3C TTML IMSC 1.2, a text and image profile that also supports Japanese features such as ruby and slanted text. EBU-TT-D is an older European TTML subset.
- CM rule (JBA T035, CM files): no caption text in the first second of the CM, and none from one second before the end. The CM metadata records whether captions exist, and adding captions makes a new CM version with a new code.
- Live programmes use real-time captioning; NHK STRL publishes research on speech-recognition captions.
- Captions cover speech, speaker changes and meaningful sounds, not only dialogue.

## How this app models it
- Viewer TV (`useChannel`): programs, CM breaks and news flashes show their text as WebVTT cues on the `<track>`, or as an equivalent caption layer in the SVG world driven by the same cue data.
- CMs (`useCmPipeline`): scenes have known durations, so cue times come from scene timing. For 15 s and 30 s CMs, clamp cues to start at >= 1.0 s and end at <= length - 1.0 s. Record `hasCaptions` in the CM metadata (see `broadcast-cm-delivery.md`).
- Programs (`useProduction`): cue files per program, generated from the script, never from a third-party transcript.
- News flashes: the caption says DRILL for drills (see `broadcast-emergency-alert.md`). Feed text is escaped plain text.
- Future exports (Remotion, YouTube, X): ship a `.vtt` sidecar with the same base name as the video, UTF-8, from the same cue data as the viewer.

## Rules for agents
- Do use WebVTT (UTF-8) as our single caption format. Generate it from one cue source; don't hand-maintain two copies.
- Do keep cues short (about two lines), in sync with speech, and readable long enough.
- Do caption meaningful sounds (for example "[soft tone]" for our neutral cue sound) and mark speakers when the Kiro talking is not obvious.
- Do keep CM captions out of the first and last second.
- Do keep caption text in English (product rule), and escape any external text.
- Don't burn captions into video unless a requirement says so; keep them toggleable.
- Don't build IMSC/TTML or ARIB STD-B36/B37 output. Name them only, as the broadcast-side formats.
- Don't copy text from W3C, ARIB, EBU or JBA documents. Summarise and link.
- Do check WCAG basics in e2e: prerecorded media with audio has captions, and controls work by keyboard.

## Sources
- W3C WebVTT, Candidate Recommendation Draft, updated 2026-05-20: https://www.w3.org/TR/webvtt1/ (not yet a full Recommendation; all browsers support it).
- W3C TTML IMSC 1.2, Recommendation, 2020-08-04: https://www.w3.org/TR/ttml-imsc1.2/
- ARIB STD-B36 (caption file exchange, JA only, paid for non-members): https://www.arib.or.jp/english/std_tr/broadcasting/std-b36.html . STD-B37 (captions in ancillary data) listed at https://www.arib.or.jp/english/std_tr/broadcasting/sb_ej.html
- JBA T035-2026 (CM caption timing, chapter 8), revised 2026-05-20: https://www.j-ba.or.jp/stance/files/25c47fb0d1994bc95c052f15b4fe734ccbc85af9.pdf . T031-2022: https://www.j-ba.or.jp/stance/files/a607303dbb0ce92ffa866717e6b0a901ee26b5b1.pdf
- EBU-TT-D, Tech 3380 v1.0.1 (2018-05): https://tech.ebu.ch/docs/tech/tech3380.pdf
- NHK STRL, automatic captions for live programs (R&D No. 182, 2020): https://www.nhk.or.jp/strl/publica/rd/182/3.html
- W3C WCAG (captions success criteria), not checked in the research report: https://www.w3.org/WAI/standards-guidelines/wcag/ . UNVERIFIED version and date; confirm the current WCAG version before citing criteria numbers.
- UNVERIFIED: that YouTube and X accept WebVTT uploads. The report does not cover platform caption formats. Check their official help pages before building the export.
- UNVERIFIED: SRT support on YouTube and X. Not in the report; do not produce SRT until confirmed.
- Research basis: `research/broadcast.md` items 9, 11, 16, 23, 24 (read 2026-12-28).
