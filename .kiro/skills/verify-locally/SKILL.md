---
name: verify-locally
description: Run the full local feedback loop for kiro-broadcast-studio (typecheck, lint, unit tests, build, secret scan, Playwright e2e against the local Amplify stack, browser screenshot). Use before committing, after any UI or flow change, or when asked to check that something works.
---
# Verify locally

All commands from `app/`.

1. Fast checks: `npm run check` (typecheck, lint, Vitest, build). Lint warnings are allowed; errors are not.
2. Secret scan: `npm run secrets`. Must say "no leaks found".
3. Guard self-test: `bash ../.kiro/hooks/scripts/guard.test.sh`. Every line must say ok.
4. Local stack for e2e (skip if `curl -s -o /dev/null -w '%{http_code}' http://localhost:5173` already says 200):
   - `aws amplifygen3 local run` (Docker: Postgres, auth, Vite on 5173). Run it as a background job.
   - API: `AMPLIFY_BACKEND_URL=http://localhost:3001 AMPLIFY_BACKEND_PUBLISHABLE_KEY=hpk_v1.local npm run dev:api` (fixed fallback lines), or `npm run dev:api:bedrock` with the same two variables to use real Bedrock through `.env`.
   - New migration? `aws amplifygen3 local migration apply`.
5. E2E: `npm run e2e`. On failure read `e2e-results/*/error-context.md` first; it has the failing assertion and a page snapshot.
6. Visual check when the UI changed: Playwright MCP `browser_navigate` to http://localhost:5173, wait for "Skip to the next", `browser_take_screenshot`, look at it. Kiros and tiles animate forever: click them with force.

Report each step with its real result. A 502 from `/api/react` or `/api/cm` is the designed fallback when Bedrock is not reachable; anything else failing is a bug.
