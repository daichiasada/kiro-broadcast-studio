# Structure

Repository root: `.kiro/` (steering, specs, agents, hooks, skills), `app/` (the web app), `media/` (Remotion video workspace), `research/` (sourced research reports), `README.md`.

## app/
- `src/catalog.ts` rooms, buildings, Kiro definitions. Slugs are stable keys in the database: never rename a slug.
- `src/state/kiroMachine.ts` reducer for Kiro state (`set`, `setIf`). Scenes that share a Kiro must use `setIf`.
- `src/use*.ts` one hook per actor or flow:
  - `useStation` guest boot, Kiro rows, persistence
  - `useEvents` incidents and Bedrock speech bubbles (`/api/react`)
  - `useCmPipeline` ad agency agent (periodic trigger, `/api/cm`), CM library, breaks, reports
  - `useProduction` production company, program library, reports
  - `useChannel` what is on air: program, break, stand-by, breaking news
  - `useHealth` AWS Health polling
- Pure logic with unit tests next to it: `cmScheduler.ts`, `programScheduler.ts`, `cmSpot.ts`, `programs.ts`, `health.ts`, `awsServices.ts`, `agencyCopy.ts`.
- `src/components/` presentational components. `Town.tsx` is the SVG world (with `TownSky.tsx`, `TownBuildings.tsx`, `RadioTower.tsx`); `src/town/` holds the pure town modules (layout, palette, signal, status); `KiroCharacter.tsx` is the only place with character art (swap art there).
- `shared/*.json` curated content (updates, programs, events). Official sources only.
- `server/` Hono API under `/api`: `app.mjs` (routes), `cmCopy.mjs` (CM script prompt and validation), `health.mjs` (AWS Health feed). Unit tests `*.test.mjs` next to them.
- `migrations/` SQL with RLS. Forward only, each must be safe for the previous app version. Source of truth is `app/migrations/`; the repo-root `migrations/` is a mirror for Amplify's Git deployments (`npm run migrations:sync`).
- `e2e/` Playwright end-to-end checks. `scripts/` helper scripts (`aws.sh` loads `.env`, `rls-check.mjs`).

## Commands (run from app/)
- `npm run check` typecheck, lint, unit tests, build. Must pass before any commit.
- `npm run e2e` browser checks against the local stack (`aws amplifygen3 local run` + `npm run dev:api`).
- `E2E_BASE_URL=<preview url> npm run e2e` the same checks against the cloud preview.
- `npm run secrets` scan the working tree and history for secrets.
- `./scripts/aws.sh <aws command>` any AWS command with credentials from `.env`.

## media/
- `src/Root.tsx` lists every composition (id, size, fps, duration). `src/Hello.tsx` is a smoke test.
- `scripts/loudnorm.mjs` two-pass loudness normalisation plus a JSON report.
- `out/` renders (ignored by Git). Commands: `npm run studio`, `npx remotion render src/index.ts <id> out/<id>.mp4`, `npm run typecheck`.
