# Lessons learned (append one line per lesson: what went wrong, the rule now)

- PostgREST query builders run only when awaited or `.then`-ed. Fire-and-forget writes must use `fire()` in `src/backend.ts`.
- React StrictMode runs effects twice in dev. One-time boot work must be shared through a module-level promise (see `loadStation`).
- Scenes that share a Kiro must reset it with `setIf`, never with `set`, or one scene undoes the other.
- Timers of a flow that must survive a program ending (the emergency order chain) need their own timer list.
- Playwright cannot click elements with infinite CSS animations as "stable": use `{ force: true }` for Kiros and tiles.
- A 502 from `/api/react` or `/api/cm` is the designed fallback when Bedrock is not reachable. E2E checks allow exactly that.
- YouTube switches the audio and title language by viewer locale. Record demos with the browser in English.
- macOS `sed -i` needs `-i ''`. Prefer small Python edits for multi-line changes.
