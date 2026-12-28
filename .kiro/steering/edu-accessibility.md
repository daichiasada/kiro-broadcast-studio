---
inclusion: fileMatch
fileMatchPattern: ["app/src/components/**", "app/src/index.css", "app/shared/**", "media/**"]
---
# Accessibility for the station, programs, CMs and videos

The station is animated and aims at beginners, so motion, captions and plain words matter most.
Target: WCAG 2.2 level AA, plus the AAA reading-level advice where it is cheap.

Sources (paraphrased; link the criterion when you cite it):
- WCAG 2.2, W3C Recommendation, 12 December 2024 version, https://www.w3.org/TR/WCAG22/ (W3C Document License, https://www.w3.org/copyright/document-license/).
- W3C WAI Captions/Subtitles, https://www.w3.org/WAI/media/av/captions/ (page dated 2024-09-17, W3C Document License).
- W3C Making Content Usable for People with Cognitive and Learning Disabilities (COGA), https://www.w3.org/TR/coga-usable/ (W3C Document License).
- CAST UDL Guidelines 3.0, https://udlguidelines.cast.org/ (2024). Reuse license UNVERIFIED: cite CAST, paraphrase only.

## Video and audio (programs, CMs, YouTube and X uploads)
- Every video we make has accurate captions (WCAG 1.2.2). Burned-in text alone does not count; also upload a caption file (`.vtt` or `.srt`).
- Every talk program and CM has a text transcript next to it. Scene `text` in `programs.json` already serves as the transcript for talk programs; keep it complete.
- If meaning is only visual (a Kiro points at a floor), say it in the narration or transcript (1.2.3, 1.2.5).
- Captions: speaker name when it changes ("Ops Kiro:"), sound cues in brackets ("[alarm]"), at most two lines, in sync with speech. Follow the WAI captions page.
- Embedded official videos: keep the official player so its own captions stay available. Do not autoplay with sound.
- Audio that plays on its own for more than 3 s needs a pause or mute control (1.4.2).

## Motion and flashes
- Nothing flashes more than three times in any one second (2.3.1). Our emergency pulse (`.emergency-frame`, `.beacon-alert`) runs a 1.2 s cycle: keep it at one pulse per second or slower.
- No large red full-screen flashes, even below the rate limit.
- Respect `prefers-reduced-motion: reduce`. `app/src/index.css` already turns off Kiro, gear and emergency animations in that mode. Any new animation needs a matching reduced-motion rule.
- Moving content that starts by itself, lasts more than 5 s and sits next to other content needs a way to pause, stop or hide it (2.2.2). The idle Kiro bob falls under this, and the CM progress bar probably does too: give the viewer a pause control, not only the OS setting.
- Scene timers (`sceneSeconds`) must let the viewer pause or step to the next scene, so slow readers are not cut off (2.2.1).

## Color and contrast
- Body text: contrast 4.5:1 or more; large text (24 px, or 18.7 px bold): 3:1 (1.4.3).
- Icons, focus rings, tile borders and chart lines: 3:1 against their background (1.4.11).
- Never use color alone to show state. On-air, alert and selected states also need text or a shape (1.4.1). Good: a red dot plus "ON AIR". Bad: the tile turns red and nothing else changes.

## Keyboard and focus
- Every clickable Kiro, tile and button works with Tab, Enter and Space (2.1.1). Use `<button>` or `role="button"` with `tabIndex={0}` and a key handler.
- Focus is always visible (2.4.7) and not hidden behind a panel (2.4.11).
- Click targets are at least 24 by 24 CSS px (2.5.8).
- Esc closes panels and returns focus to what opened them.

## Text alternatives
- Every meaningful SVG has `role="img"` and an `aria-label` or `<title>` that says what it shows (1.1.1). `Station.tsx` already labels the building scene; do the same for new art.
- Decorative SVG parts get `aria-hidden="true"`.
- A Kiro's label names the character and its state: "Ops Kiro, monitoring", not "kiro-ops-svg".
- Thumbnails and images in posts for YouTube and X need alt text written in the house style.

## Reading level and cognitive load
- Aim for text a reader with about nine years of school can follow (3.1.5 advice). Check with the reader test in `edu-writing-style.md`.
- Follow COGA patterns: one idea per sentence, familiar words, clear headings, no time pressure, and the same control in the same place on every screen.
- Offer each lesson in more than one form (scene, transcript, quiz with feedback), in the spirit of UDL.

## How to check
Automated (from `app/`, Playwright, `npm run e2e`):
- Emulate reduced motion (`page.emulateMedia({ reducedMotion: 'reduce' })`) and assert that animated elements report `animation-name: none`.
- Tab through the station and assert each Kiro and tile gets focus and opens its panel with Enter.
- Assert every `svg[role="img"]` has a non-empty accessible name.
- An axe-core scan (`@axe-core/playwright`) is not installed yet. Adding a dev dependency needs the owner's OK.

Manual (record results in the review notes):
- Watch each new video with captions on and sound off: is anything missing?
- Check contrast of new colors with a contrast checker.
- Count flashes in any new effect frame by frame.
- Use the station with the keyboard only, then with macOS VoiceOver for one full program.
