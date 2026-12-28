---
inclusion: auto
name: edu-writing-style
description: Use when you write or edit any viewer-facing English text (talk program scenes, CM lines, speech bubbles, lessons, quizzes, video scripts) to apply the house style and run the reader test.
---
# House writing style for educational content

Our readers are beginners in cloud and AI, and many read English as a second language.
Write so that they understand each sentence on the first read.

Sources (paraphrased, not copied; our rules adapt them):
- Google developer documentation style guide, https://developers.google.com/style (CC BY 4.0, page dated 2026-10-09).
- Google Technical Writing One and Tech Writing for Accessibility, https://developers.google.com/tech-writing (CC BY 4.0, 2025-03-28 and 2025-03-31).
- US federal plain language guidance, https://digital.gov/guides/plain-language and archive https://github.com/GSA/plainlanguage.gov (public domain, CC0 1.0).

## Sentences
- One idea per sentence. Aim for 20 words or fewer; split anything over 25.
- Active voice with a clear actor: "Amplify builds your app", not "Your app is built".
- Put the main point first, then the detail.
- Use everyday words: "use", not "utilize"; "help", not "facilitate"; "start", not "commence".
- No idioms or puns that a translator cannot handle ("hit it out of the park", "a piece of cake").
- Use "you" for the viewer. Characters may use "we" for the station.

## Terms
- Define a technical term the first time it appears in a program, CM or lesson, in plain words: "An environment is a separate copy of your app with its own URL."
- Use one term per concept. Do not switch between synonyms.
- Spell out an abbreviation on first use, except AWS, URL, API and AI: "command line interface (CLI)".

Canonical terms in this app (use exactly these):
| Term | Meaning | Do not write |
|---|---|---|
| Kiro | The AI coding product and our characters' name | KIRO, kiro (in prose) |
| Programming Kiro | Picks which program or CM airs, and when | Producer Kiro, scheduler |
| Master Control Kiro | Plays the broadcast, orders emergency news | Master Kiro, MCR Kiro |
| CM | A 15 s or 30 s commercial about an AWS or Kiro update | ad, commercial spot |
| program | A talk program (scenes) or an embedded official video | show, episode |
| break | The CM slot between two programs | ad break, intermission |
| as-run report | The log of what actually aired | playlog, run log |
| AWS Health | The service behind the public AWS Health Dashboard | AWS status page |
| Region | An AWS Region, capital R, e.g. "the Asia Pacific (Tokyo) Region" | region, zone |

Other character names come from `app/src/catalog.ts` (Gateway Kiro, Ops Kiro, Engineer Kiro, CM Creator Kiro, Program Creator Kiro).

## Tone
- Friendly and calm. Facts carry the excitement; adjectives do not.
- No hype words: revolutionary, game-changer, seamless, effortless, blazing fast, magic, best-ever, unleash, supercharge.
- No claims we cannot source: "the fastest", "the only", "everyone uses".
- Do not imply AWS endorses us or that a quiz is official exam prep.

Good CM line: "Amplify now gives each environment its own database. Test in preview, then ship." (15 words, one source.)
Bad CM line: "Amplify's game-changing new feature will revolutionize how you deploy forever!" (hype, no fact.)

Good scene text: "A preview environment is where you test. Every push to a non-main branch can deploy there and get a live URL."
Bad scene text: "Leveraging Amplify's multi-env paradigm, deployments to non-prod targets are facilitated via branch-based CI." (jargon, passive, undefined terms.)

## Format
- English, US spelling: color, behavior, center, license (noun and verb).
- Dates: "December 28, 2026" in prose; `2026-12-28` in data and citations. Never "12/28".
- Times: "16:59 JST" with the zone.
- Numbers: words for zero to nine in prose ("three scenes"), digits for 10 and up, and always digits with units ("5 s", "15 s", "90 days", "256 BCUs").
- Durations in UI and data: "15 s", "30 s", "5 min".
- Sentence case for titles: "Preview before production", not "Preview Before Production".
- Speech bubbles: 12 words or fewer. Scene text: 2 to 4 sentences, 60 words or fewer.

## Reader test (required before content ships)
1. Start a fresh subagent with no context from this session. Give it only the draft text, not the sources or this file.
2. Tell it: "You are a beginner who reads English as a second language. List every word, sentence or step you could not understand or had to guess. Then say in one sentence what the text teaches."
3. Fix each item it lists. If its one-sentence summary does not match the learning objective, rewrite the draft.
4. Record the subagent's list and your fixes in the review notes.
