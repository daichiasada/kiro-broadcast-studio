# Lessons learned (append one line per lesson: what went wrong, the rule now)

- PostgREST query builders run only when awaited or `.then`-ed. Fire-and-forget writes must use `fire()` in `src/backend.ts`.
- React StrictMode runs effects twice in dev. One-time boot work must be shared through a module-level promise (see `loadStation`).
- Scenes that share a Kiro must reset it with `setIf`, never with `set`, or one scene undoes the other.
- Timers of a flow that must survive a program ending (the emergency order chain) need their own timer list.
- Playwright cannot click elements with infinite CSS animations as "stable": use `{ force: true }` for Kiros and tiles.
- A 502 from `/api/react` or `/api/cm` is the designed fallback when Bedrock is not reachable. E2E checks allow exactly that.
- YouTube switches the audio and title language by viewer locale. Record demos with the browser in English.
- macOS `sed -i` needs `-i ''`. Prefer small Python edits for multi-line changes.
- Agents with a `permissions` block load only on the V3 engine. Headless runs default to V2 and fail with `Mode '<agent>' not found`: use `--v3` (factory.sh).
- The guard hook is the real boundary: the model refusing a command is not enough. Verified that the hook blocks reading app/.env even with --trust-all-tools.
- Bedrock Nova Reel, Nova Canvas and Nova Sonic v1 reached end of life in Sept 2026. Do not plan on them; make videos with Remotion.
- ARIB Japanese standards are paid; JBA T032 and the JBA/JAAA CM delivery rules are free. Summarise in our own words and link, never copy.
- The Kiro icon in github.com/kirodotdev/Kiro has no license file (All Rights Reserved, and Kiro is an AWS trademark). The owner approved using it on 2026-12-28 under `brand.md`; it is fetched by hash, never committed. The owner also approved customised Kiro characters traced from it (`kiroGhost.ts`).
- Judge a check by its exit code, not by grepping its output. A filter on "Tests " hid "Test Files 1 failed" (Vitest was picking up e2e/*.spec.ts). Vitest now excludes e2e/.
